import type { StateCreator } from 'zustand';
import {
  blockEnd,
  findPlacementError,
  getSelected,
  insertSorted,
  refreshEffectData,
  selectWhere
} from '@/lib/blocks';
import type { GlyphBlock } from '@/lib/glyph_model';
import { nanoid } from 'nanoid';
import { showError } from '@/lib/notify';
import { session } from '@/lib/session';
import type { AppStore } from '.';

export type SelectionSlice = {
  clipboard: GlyphBlock[];
  /** Selects a block, or several that are shown as one, keeping the rest of the selection if `isAdditive`. */
  setSelected: (
    blocks: GlyphBlock | GlyphBlock[],
    isSelected: boolean,
    isAdditive?: boolean
  ) => void;
  selectIds: (ids: Set<string>) => void;
  selectAll: (isSelected?: boolean) => void;
  selectAtPlayhead: () => void;
  /** Selects one row, or adds it to the selection. */
  selectRow: (from: number, isAdditive: boolean, to?: number) => void;
  copySelected: () => void;
  cutSelected: () => void;
  /** Pastes with the earliest block at `time`, or at the playhead. */
  paste: (time?: number) => void;
  /** Puts a copy of the selection right after it. */
  duplicateSelected: () => void;
};

export const createSelectionSlice: StateCreator<AppStore, [], [], SelectionSlice> = (set, get) => {
  const select = (isMatch: (block: GlyphBlock) => boolean) =>
    set(({ items }) => ({ items: selectWhere(items, isMatch) }));

  /** Adds copies that keep their spacing, with the earliest one at `time`, and selects them. */
  const insertCopies = (blocks: GlyphBlock[], time: number, change: string) => {
    if (blocks.length === 0) return;
    const { audioDuration, commit } = get();
    const shift = time - Math.min(...blocks.map((block) => block.startTimeMilis));
    const items = selectWhere(get().items, () => false);
    let count = 0;
    for (const source of blocks) {
      const row = items[source.glyphId];
      const block = {
        ...source,
        id: nanoid(),
        startTimeMilis: source.startTimeMilis + shift,
        isSelected: true
      };
      if (findPlacementError(block, row, audioDuration)) continue;
      items[source.glyphId] = insertSorted(row, block);
      count++;
    }
    if (count < blocks.length) {
      showError(
        count === 0 ? 'No room here' : `${blocks.length - count} blocks did not fit`,
        'Other blocks are in the way, or the song ends too soon.'
      );
    }
    if (count > 0) commit(items, `${change} ${count === 1 ? 'block' : `${count} blocks`}`);
  };

  return {
    clipboard: [],

    setSelected: (targets, isSelected, isAdditive = false) => {
      const ids = new Set([targets].flat().map((block) => block.id));
      const keepsOthers = isAdditive || get().settings.isMultiSelectActive;
      select((block) => (ids.has(block.id) ? isSelected : keepsOthers && block.isSelected));
    },

    selectIds: (ids) => select((block) => ids.has(block.id)),

    selectAll: (isSelected = true) => select(() => isSelected),

    selectAtPlayhead: () => {
      const now = session.audioPosition;
      select(
        (block) => block.isSelected || (block.startTimeMilis <= now && now <= blockEnd(block))
      );
    },

    selectRow: (from, isAdditive, to = from) =>
      select(
        ({ glyphId, isSelected }) =>
          (from <= glyphId && glyphId <= to) || (isAdditive && isSelected)
      ),

    copySelected: () => {
      const clipboard = getSelected(get().items);
      if (clipboard.length > 0) set({ clipboard });
    },

    cutSelected: () => {
      get().copySelected();
      get().removeSelected();
    },

    paste: (time = session.audioPosition) => {
      const { clipboard, settings } = get();
      const blocks = settings.overwritePasteBrightness
        ? clipboard.map((block) =>
            refreshEffectData(block, { ...block, startingBrightness: settings.newBlockBrightness })
          )
        : clipboard;
      insertCopies(blocks, time, 'Paste');
    },

    duplicateSelected: () => {
      const blocks = getSelected(get().items);
      insertCopies(blocks, Math.max(...blocks.map(blockEnd)), 'Duplicate');
    }
  };
};
