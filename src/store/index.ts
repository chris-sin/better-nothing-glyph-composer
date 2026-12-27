import { create, useStore } from 'zustand';
import { temporal, type TemporalState } from 'zundo';
import { fitToAudio, getSelected, isGlyphStore, sortBlocks } from '@/lib/blocks';
import { findDeviceByZoneCount, getDevice, hasSameZones, type DeviceId } from '@/lib/devices';
import type { GlyphBlock, GlyphStore } from '@/lib/glyph_model';
import { showError } from '@/lib/notify';
import { kEmptyWatermark, session } from '@/lib/session';
import { type AutoSlice, createAutoSlice } from './auto';
import { type BlocksSlice, createBlocksSlice } from './blocks';
import { createSelectionSlice, type SelectionSlice } from './selection';
import { createUndoSteps } from './undo_steps';
import { createRowsSlice, type RowsSlice } from './rows';
import { createSettingsSlice, type SettingsSlice } from './settings';

const kHistoryLimit = 100;

const undoSteps = createUndoSteps<GlyphStore>();

type ProjectSlice = {
  phoneModel: DeviceId;
  /** Blocks per zone, sorted by start time. Never change these in place: undo relies on it. */
  items: GlyphStore;
  /** In milliseconds, or 0 while no audio is loaded. */
  audioDuration: number;
  isPlaying: boolean;
  /** The zones the pointer is on, first and last, which the phone points out. */
  hoveredZones: [from: number, to: number] | null;
  setHoveredZones: (zones: AppStore['hoveredZones']) => void;
  /** Replaces all blocks and reports whether they fit the current phone. */
  importBlocks: (items: GlyphStore, change?: string) => boolean;
  /** What the last change did, such as "Move 3 blocks". Undo and redo show it. */
  lastChange: string;
  /** Time in milliseconds that a dragged block lines up with. */
  snapLine: number | null;
  /** The only way to change blocks. See `createUndoSteps` for `mergeKey`. */
  commit: (items: GlyphStore, change: string, mergeKey?: string) => void;
};

export type AppStore = ProjectSlice &
  BlocksSlice &
  SelectionSlice &
  SettingsSlice &
  AutoSlice &
  RowsSlice;

const emptyRows = (id: DeviceId): GlyphStore =>
  Object.fromEntries(Array.from({ length: getDevice(id).zoneCount }, (_, zone) => [zone, []]));

const isSameBlock = (a: GlyphBlock, b: GlyphBlock) =>
  a === b ||
  (Object.keys(a) as (keyof GlyphBlock)[]).every(
    (key) => key === 'isSelected' || a[key] === b[key]
  );

/** Compares blocks but not the selection, so that selecting is not an undo step. */
const hasSameBlocks = (a: GlyphStore, b: GlyphStore) =>
  a === b ||
  (Object.keys(a).length === Object.keys(b).length &&
    Object.keys(a).every((key) => {
      const [rowA, rowB] = [a[+key], b[+key]];
      return (
        rowA === rowB ||
        (rowA.length === rowB.length && rowA.every((block, i) => isSameBlock(block, rowB[i])))
      );
    }));

export const useAppStore = create<AppStore>()(
  temporal(
    (set, get, api) => ({
      ...createBlocksSlice(set, get, api),
      ...createSelectionSlice(set, get, api),
      ...createSettingsSlice(set, get, api),
      ...createAutoSlice(set, get, api),
      ...createRowsSlice(set, get, api),
      phoneModel: 'NP1',
      items: emptyRows('NP1'),
      audioDuration: 0,
      isPlaying: false,
      hoveredZones: null,
      lastChange: '',
      snapLine: null,

      commit: (items, lastChange, mergeKey) => {
        if (hasSameBlocks(items, get().items)) return set({ items });
        const ids = mergeKey && getSelected(items).map((block) => block.id);
        const isNewStep = undoSteps.isNewStep(mergeKey && `${mergeKey} ${ids}`);
        // Nothing is recorded while paused, so undo goes back to before the first change.
        if (!isNewStep) history().pause();
        set({ items, lastChange });
        if (!isNewStep) history().resume();
      },

      setHoveredZones: (hoveredZones) => set({ hoveredZones }),

      importBlocks: (imported, change = 'Import') => {
        const { items, audioDuration } = get();
        const zoneCount = Object.keys(imported).length;
        if (zoneCount !== Object.keys(items).length) {
          const match = findDeviceByZoneCount(zoneCount);
          showError(
            'Import Error - Phone Model Mismatch',
            match
              ? `These glyphs were made for ${match.name}. Choose that device and import again.`
              : `No supported phone has ${zoneCount} glyph zones.`,
            2800
          );
          return false;
        }
        const sorted = sortBlocks(imported);
        // Before the audio is ready its length is unknown; setAudioDuration trims the blocks then.
        get().commit(audioDuration > 0 ? fitToAudio(sorted, audioDuration) : sorted, change);
        return true;
      }
    }),
    {
      partialize: ({ items, lastChange }) => ({ items, lastChange }),
      equality: (past, current) => hasSameBlocks(past.items, current.items),
      limit: kHistoryLimit
    }
  )
);

export const useHistory = <T>(
  selector: (state: TemporalState<Pick<AppStore, 'items' | 'lastChange'>>) => T
): T => useStore(useAppStore.temporal, selector);

export const history = () => useAppStore.temporal.getState();

export function undo() {
  undoSteps.reset();
  history().undo();
}

export function redo() {
  undoSteps.reset();
  history().redo();
}

/** Makes everything until `endGesture` one undo step, such as the many moves of one drag. */
export const startGesture = () => undoSteps.startGesture(useAppStore.getState().items);

export function endGesture() {
  const origin = undoSteps.endGesture();
  // Dragging something back to where it was is not a change.
  if (origin && hasSameBlocks(origin, useAppStore.getState().items)) {
    const { pastStates } = history();
    useAppStore.setState({ lastChange: pastStates.at(-1)?.lastChange });
    useAppStore.temporal.setState({ pastStates: pastStates.slice(0, -1) });
  }
}

export const countBlocks = (items: GlyphStore) =>
  Object.values(items).reduce((count, row) => count + row.length, 0);

/** Discards all blocks and the undo history, for the current phone or a different one. */
export function resetProject(phoneModel = useAppStore.getState().phoneModel) {
  undoSteps.reset();
  if (phoneModel !== useAppStore.getState().phoneModel)
    useAppStore.setState({ collapsedLights: [] });
  useAppStore.setState({
    phoneModel,
    items: emptyRows(phoneModel),
    clipboard: [],
    hoveredZones: null
  });
  useAppStore.getState().updateAuto({ skippedLights: [] });
  history().clear();
}

/** Changes the phone. Blocks are only kept if the lights are the same. */
export function switchPhone(id: DeviceId) {
  if (hasSameZones(id, useAppStore.getState().phoneModel)) useAppStore.setState({ phoneModel: id });
  else resetProject(id);
}

/** Call once the audio is ready. Blocks beyond its end are cut off. */
export function setAudioDuration(audioDuration: number) {
  const { items } = useAppStore.getState();
  useAppStore.setState({
    audioDuration,
    items: audioDuration > 0 ? fitToAudio(items, audioDuration) : items
  });
  useAppStore.getState().updateAuto({ span: null });
  history().clear();
}

/** Leaves an empty editor without a song. */
export function closeProject() {
  setAudioDuration(0);
  resetProject();
  Object.assign(session, {
    audioPosition: 0,
    audioUrl: undefined,
    watermark: kEmptyWatermark,
    watermarkDots: []
  });
}

export function importProject(json: string) {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    data = undefined;
  }
  if (isGlyphStore(data)) useAppStore.getState().importBlocks(data);
  else showError('Import Error - Glyph data', 'This is not a valid project file.', 2100);
}
