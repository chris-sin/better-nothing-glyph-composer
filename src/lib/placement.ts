/** Finds room for blocks. Nothing here fails: blocks end up as close as possible to the wish. */
import { blockEnd, kMinBlockDuration, mapRows, refreshEffectData, sortBlocks } from './blocks';
import { kImportedEffectId } from './effects';
import type { GlyphBlock, GlyphStore } from './glyph_model';
import { clamp } from './math';
import { msToFrame } from './time';

/** A gap shorter than this is not worth squeezing a new block into. */
const kMinRoom = 100;
/** Touching blocks can overlap by rounding, because their times add up from frames. */
const kTolerance = 0.01;
const kMaxObstacles = 200;

type Span = { start: number; duration: number };

/** Index of the first block that ends after `time`. */
function firstEndingAfter(row: GlyphBlock[], time: number): number {
  let [low, high] = [0, row.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (blockEnd(row[middle]) > time) high = middle;
    else low = middle + 1;
  }
  return low;
}

/** Fits a new block into the free space at `start`, shorter if needed, or returns undefined. */
export function findRoom(
  row: GlyphBlock[],
  audioDuration: number,
  { start, duration }: Span
): Span | undefined {
  const index = firstEndingAfter(row, start + kTolerance);
  const gapStart = index > 0 ? blockEnd(row[index - 1]) : 0;
  const gapEnd = Math.min(row[index]?.startTimeMilis ?? Infinity, audioDuration);
  if (start < 0 || start >= gapEnd) return;
  const room = gapEnd - start;
  const from = room < Math.min(duration, kMinRoom) ? Math.max(gapStart, gapEnd - duration) : start;
  const fitted = Math.min(duration, gapEnd - from);
  return fitted >= kMinBlockDuration ? { start: from, duration: fitted } : undefined;
}

type Move = {
  /** In milliseconds. */
  shift: number;
  /** Where the blocks of a zone go. They stay in theirs if this is left out. */
  toZone?: (zone: number) => number;
};

/**
 * Moves the selected blocks together, keeping their distances. If something is in the way they go
 * to the nearest place where all of them fit; without one they stay where they are.
 */
export function moveBlocks(
  items: GlyphStore,
  audioDuration: number,
  { shift: wish, toZone = (zone) => zone }: Move
): GlyphStore {
  const selected = Object.values(items)
    .flat()
    .filter((block) => block.isSelected);
  if (selected.length === 0) return items;

  const others = mapRows(items, (row) => row.filter((block) => !block.isSelected));
  const range: [number, number] = [
    -Math.min(...selected.map((block) => block.startTimeMilis)),
    audioDuration - Math.max(...selected.map(blockEnd))
  ];
  const shift = findFreeShift(selected, others, toZone, clamp(wish, ...range), range);
  const changesZone = selected.some(({ glyphId }) => toZone(glyphId) !== glyphId);
  if (shift === undefined || (shift === 0 && !changesZone)) return items;

  const moved = { ...others };
  for (const block of selected) {
    const glyphId = toZone(block.glyphId);
    const startTimeMilis = Math.max(0, block.startTimeMilis + shift);
    moved[glyphId] = [...moved[glyphId], { ...block, glyphId, startTimeMilis }];
  }
  return sortBlocks(moved);
}

function findFreeShift(
  selected: GlyphBlock[],
  others: GlyphStore,
  toZone: (zone: number) => number,
  wish: number,
  [min, max]: [number, number]
): number | undefined {
  /** Follows `direction` past one obstacle after the other until everything fits. */
  const search = (direction: 1 | -1): number | undefined => {
    let shift = wish;
    for (let i = 0; i < kMaxObstacles; i++) {
      let next = shift;
      for (const block of selected) {
        const row = others[toZone(block.glyphId)];
        const start = block.startTimeMilis + shift;
        const end = start + block.durationMilis;
        let index = firstEndingAfter(row, start + kTolerance);
        // Going left, the last obstacle is the one to get past; going right, the first.
        for (; row[index] && row[index].startTimeMilis < end - kTolerance; index++) {
          const pastIt =
            direction > 0
              ? blockEnd(row[index]) - block.startTimeMilis
              : row[index].startTimeMilis - blockEnd(block);
          next = direction > 0 ? Math.max(next, pastIt) : Math.min(next, pastIt);
        }
      }
      if (next < min - kTolerance || next > max + kTolerance) return;
      if (next === shift) return shift;
      shift = next;
    }
  };
  const found = [search(-1), search(1)].filter((shift) => shift !== undefined);
  return found.toSorted((a, b) => Math.abs(a - wish) - Math.abs(b - wish))[0];
}

/** Moves one end of each selected block by `delta`, up to the next block. */
export function resizeBlocks(
  items: GlyphStore,
  audioDuration: number,
  edge: 'start' | 'end',
  delta: number
): GlyphStore {
  return mapRows(items, (row) => {
    if (!row.some((block) => block.isSelected)) return row;
    return row.map((block, i) => {
      if (!block.isSelected) return block;
      const end = blockEnd(block);
      if (edge === 'end') {
        const limit = Math.min(row[i + 1]?.startTimeMilis ?? Infinity, audioDuration);
        const next = clamp(end + delta, block.startTimeMilis + kMinBlockDuration, limit);
        return withSpan(block, block.startTimeMilis, next);
      }
      const limit = i > 0 ? blockEnd(row[i - 1]) : 0;
      return withSpan(
        block,
        clamp(block.startTimeMilis + delta, limit, end - kMinBlockDuration),
        end
      );
    });
  });
}

function withSpan(block: GlyphBlock, start: number, end: number): GlyphBlock {
  const next = { ...block, startTimeMilis: start, durationMilis: end - start };
  if (block.effectId !== kImportedEffectId) return refreshEffectData(block, next);
  // Imported light stays at its place in the song when the beginning is cut off or extended.
  const hidden = msToFrame(Math.max(0, start - block.startTimeMilis));
  const added = msToFrame(Math.max(0, block.startTimeMilis - start));
  const { effectData } = block;
  const padding = new Array<number>(added).fill(effectData[0] ?? 0);
  return refreshEffectData(
    { ...block, effectData: [...padding, ...effectData.slice(hidden)] },
    next
  );
}

/** Cuts the selected blocks in two at `time`. The light they give stays the same. */
export function splitBlocks(items: GlyphStore, time: number, newId: () => string): GlyphStore {
  const canSplit = (block: GlyphBlock) =>
    block.isSelected &&
    time - block.startTimeMilis >= kMinBlockDuration &&
    blockEnd(block) - time >= kMinBlockDuration;

  return mapRows(items, (row) => {
    if (!row.some(canSplit)) return row;
    return row.flatMap((block) => {
      if (!canSplit(block)) return [block];
      const frames = msToFrame(time - block.startTimeMilis);
      // An effect would start over in both halves, so they keep its light but not its name.
      const effectId = block.effectId === 0 ? 0 : kImportedEffectId;
      const part = (startTimeMilis: number, end: number, effectData: number[]) => ({
        ...block,
        id: newId(),
        effectId,
        startTimeMilis,
        durationMilis: end - startTimeMilis,
        effectData
      });
      return [
        part(block.startTimeMilis, time, block.effectData.slice(0, frames)),
        part(time, blockEnd(block), block.effectData.slice(frames))
      ];
    });
  });
}
