import { nanoid } from 'nanoid';
import type { StateCreator } from 'zustand';
import {
  createBlock,
  editSelected,
  findPlacementError,
  getSelected,
  insertSorted,
  mapRows,
  refreshEffectData,
  selectWhere
} from '@/lib/blocks';
import type { BlockChanges, GlyphPattern, GlyphStore } from '@/lib/glyph_model';
import { showError } from '@/lib/notify';
import { findRoom, moveBlocks, resizeBlocks, splitBlocks } from '@/lib/placement';
import { getRows, moveByRows } from '@/lib/rows';
import type { AppStore } from '.';

export type BlocksSlice = {
  addBlock: (zone: number, startTimeMilis: number, durationMilis?: number) => void;
  /** Adds one block to every zone from `from` to `to`, inclusive. */
  fillZones: (from: number, to: number, startTimeMilis: number, durationMilis?: number) => void;
  generateBlocks: (pattern: GlyphPattern) => void;
  removeSelected: () => void;
  updateSelected: (changes: BlockChanges) => void;
  /** Moves the selected blocks as far as there is room. A drag passes the blocks it began with. */
  moveSelected: (shift: number, rowShift?: number, origin?: GlyphStore) => void;
  resizeSelected: (edge: 'start' | 'end', delta: number, origin?: GlyphStore) => void;
  splitSelected: (time: number) => void;
};

const kFieldNames: Record<keyof BlockChanges, string> = {
  startTimeMilis: 'start',
  durationMilis: 'duration',
  startingBrightness: 'brightness',
  effectId: 'effect'
};

const plural = (count: number) => (count === 1 ? 'block' : `${count} blocks`);

export const createBlocksSlice: StateCreator<AppStore, [], [], BlocksSlice> = (_, get) => {
  const selectedName = () => plural(getSelected(get().items).length);

  /** Adds a block to each zone that has room, and selects what was added. */
  const add = (zones: number[], start: number, duration = get().settings.newBlockDuration) => {
    const { audioDuration, settings, commit } = get();
    const items = settings.isMultiSelectActive
      ? { ...get().items }
      : selectWhere(get().items, () => false);
    let count = 0;
    for (const glyphId of zones) {
      const room = findRoom(items[glyphId], audioDuration, { start, duration });
      if (!room) continue;
      const block = createBlock({
        glyphId,
        startTimeMilis: room.start,
        durationMilis: room.duration,
        startingBrightness: settings.newBlockBrightness
      });
      items[glyphId] = insertSorted(items[glyphId], { ...block, isSelected: true });
      count++;
    }
    if (count > 0) commit(items, `Add ${plural(count)}`);
    if (count < zones.length) {
      showError(
        count === 0 ? 'No room here' : `No room in ${zones.length - count} of the rows`,
        'There is already a block at this time.'
      );
    }
  };

  return {
    addBlock: (zone, start, duration) => add([zone], start, duration),

    fillZones: (from, to, start, duration) =>
      add(
        Array.from({ length: to - from + 1 }, (_, i) => from + i),
        start,
        duration
      ),

    generateBlocks: ({ zone, start, end, duration, gap, brightness, effectId }) => {
      const { audioDuration } = get();
      const items = { ...get().items };
      const zones = zone === 'all' ? Object.keys(items).map(Number) : [zone];
      let skipped = 0;
      for (let time = start; time < end; time += duration + gap) {
        for (const glyphId of zones) {
          const block = createBlock({
            glyphId,
            startTimeMilis: time,
            durationMilis: duration,
            startingBrightness: brightness,
            effectId
          });
          if (findPlacementError(block, items[glyphId], audioDuration)) skipped++;
          else items[glyphId] = insertSorted(items[glyphId], block);
        }
      }
      if (skipped > 0) showError(`${plural(skipped)} did not fit`, 'The others were added.');
      get().commit(items, 'Generate blocks');
    },

    removeSelected: () => {
      const { items, commit } = get();
      if (getSelected(items).length === 0) return;
      commit(
        mapRows(items, (row) => row.filter((block) => !block.isSelected)),
        `Delete ${selectedName()}`
      );
    },

    updateSelected: (changes) => {
      const keys = Object.keys(changes) as (keyof BlockChanges)[];
      const isOnlyMoved = keys.every((key) => key === 'startTimeMilis');
      const { items, error } = editSelected(get().items, get().audioDuration, (block) => {
        const next = { ...block, ...changes };
        return isOnlyMoved ? next : refreshEffectData(block, next);
      });
      if (error) showError('Some blocks were not changed', error);
      const names = keys.map((key) => kFieldNames[key]).join(' and ');
      get().commit(items, `Change ${names}`, `edit ${names}`);
    },

    moveSelected: (shift, rowShift = 0, origin = get().items) => {
      const { audioDuration, commit, phoneModel, collapsedLights } = get();
      const zones = getSelected(origin).map((block) => block.glyphId);
      const rows = getRows(phoneModel, collapsedLights);
      commit(
        moveBlocks(origin, audioDuration, { shift, toZone: moveByRows(rows, zones, rowShift) }),
        `Move ${selectedName()}`,
        'move'
      );
    },

    resizeSelected: (edge, delta, origin = get().items) =>
      get().commit(
        resizeBlocks(origin, get().audioDuration, edge, delta),
        `Resize ${selectedName()}`,
        'resize'
      ),

    splitSelected: (time) => {
      const { items, commit } = get();
      const split = splitBlocks(items, time, nanoid);
      if (Object.keys(items).some((zone) => split[+zone] !== items[+zone])) {
        commit(split, `Split ${selectedName()}`);
      } else {
        showError('Nothing to split', 'Select a block and put the playhead on it.');
      }
    }
  };
};
