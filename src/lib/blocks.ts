import { nanoid } from 'nanoid';
import { kTimeStepMilis } from './consts';
import { buildEffectData, kImportedEffectId } from './effects';
import type { GlyphBlock, GlyphStore } from './glyph_model';
import { msToFrame } from './time';

export const kMinBlockDuration = 20;

/** Block times come from adding up 16.666 ms frames, so touching blocks can overlap by rounding. */
const kTolerance = 0.01;

export const blockEnd = (block: GlyphBlock) => block.startTimeMilis + block.durationMilis;

/**
 * Brightness of a block at one of its frames. A block that starts between two frames can reach one
 * frame further than its light data, which would be a dark flicker before a block that touches it.
 */
export const brightnessAt = ({ effectData }: GlyphBlock, frame: number) =>
  effectData[frame] ?? effectData[frame - 1] ?? 0;

type NewBlock = Pick<
  GlyphBlock,
  'glyphId' | 'startTimeMilis' | 'durationMilis' | 'startingBrightness'
> & { effectId?: number };

export function createBlock({ effectId = 0, ...block }: NewBlock): GlyphBlock {
  return {
    ...block,
    id: nanoid(),
    effectId,
    isSelected: false,
    effectData: buildEffectData(effectId, block.startingBrightness, block.durationMilis)
  };
}

/** Returns `next` with light data that matches its duration, brightness and effect. */
export function refreshEffectData(previous: GlyphBlock, next: GlyphBlock): GlyphBlock {
  if (next.effectId !== kImportedEffectId) {
    const { effectId, startingBrightness, durationMilis } = next;
    return { ...next, effectData: buildEffectData(effectId, startingBrightness, durationMilis) };
  }
  // The effect behind imported data is unknown, so stretch or dim what is there.
  const scale = next.startingBrightness / (previous.startingBrightness || 1);
  const last = previous.effectData.at(-1) ?? 0;
  const effectData = Array.from({ length: msToFrame(next.durationMilis) }, (_, i) =>
    Math.round((previous.effectData[i] ?? last) * scale)
  );
  return { ...next, effectData };
}

export function insertSorted(row: GlyphBlock[], block: GlyphBlock): GlyphBlock[] {
  const index = row.findIndex((other) => other.startTimeMilis > block.startTimeMilis);
  return index === -1 ? [...row, block] : row.toSpliced(index, 0, block);
}

const sortRow = (row: GlyphBlock[]) => row.toSorted((a, b) => a.startTimeMilis - b.startTimeMilis);

export function mapRows(items: GlyphStore, update: (row: GlyphBlock[]) => GlyphBlock[]) {
  return Object.fromEntries(
    Object.entries(items).map(([zone, row]) => [zone, update(row)])
  ) as GlyphStore;
}

export const sortBlocks = (items: GlyphStore) => mapRows(items, sortRow);

export const getSelected = (items: GlyphStore) =>
  Object.values(items)
    .flat()
    .filter((block) => block.isSelected);

/** Sets the selection to the blocks that match. Rows that don't change keep their identity. */
export function selectWhere(items: GlyphStore, isMatch: (block: GlyphBlock) => boolean) {
  return mapRows(items, (row) =>
    row.every((block) => block.isSelected === isMatch(block))
      ? row
      : row.map((block) => ({ ...block, isSelected: isMatch(block) }))
  );
}

/** Explains why `block` can't be placed in `row`, or returns undefined if it can. */
export function findPlacementError(
  block: GlyphBlock,
  row: GlyphBlock[],
  audioDuration: number
): string | undefined {
  if (block.durationMilis < kMinBlockDuration) {
    return `A glyph block must last at least ${kMinBlockDuration}ms.`;
  }
  if (block.startTimeMilis < 0 || blockEnd(block) > audioDuration + kTolerance) {
    return "Glyph timings must be within the audio's time bounds.";
  }
  const overlaps = row.some(
    (other) =>
      other.id !== block.id &&
      block.startTimeMilis < blockEnd(other) - kTolerance &&
      blockEnd(block) > other.startTimeMilis + kTolerance
  );
  return overlaps ? 'It would overlap another block.' : undefined;
}

export type EditResult = { items: GlyphStore; error?: string };

/** Changes each selected block on its own, skipping those that would no longer fit. */
export function editSelected(
  items: GlyphStore,
  audioDuration: number,
  edit: (block: GlyphBlock) => GlyphBlock
): EditResult {
  let error: string | undefined;
  const edited = mapRows(items, (row) => {
    let result = row;
    for (const block of row.filter((block) => block.isSelected)) {
      const next = edit(block);
      const problem = findPlacementError(next, result, audioDuration);
      if (problem) error = problem;
      else result = result.map((other) => (other.id === block.id ? next : other));
    }
    return result === row ? row : sortRow(result);
  });
  return { items: edited, error };
}

/** Shifts blocks in time and cuts off whatever falls outside the audio. */
export function fitToAudio(items: GlyphStore, audioDuration: number, shift = 0): GlyphStore {
  return mapRows(items, (row) => {
    const fitted = row.flatMap((block) => {
      const start = block.startTimeMilis + shift;
      const hiddenFrames = start < 0 ? Math.ceil(-start / kTimeStepMilis) : 0;
      const startTimeMilis = Math.max(0, start);
      const durationMilis = Math.min(start + block.durationMilis, audioDuration) - startTimeMilis;
      const frames = msToFrame(durationMilis);
      if (frames < 1) return [];
      if (shift === 0 && durationMilis >= block.durationMilis - kTolerance) return [block];
      const effectData = block.effectData.slice(hiddenFrames, hiddenFrames + frames);
      return [{ ...block, startTimeMilis, durationMilis, effectData }];
    });
    return fitted.length === row.length && fitted.every((block, i) => block === row[i])
      ? row
      : fitted;
  });
}

/** The part of a block between two times, as a list of one or none. */
function cropBlock(block: GlyphBlock, from: number, to: number): GlyphBlock[] {
  const start = Math.max(block.startTimeMilis, from);
  const end = Math.min(blockEnd(block), to);
  if (start === block.startTimeMilis && end === blockEnd(block)) return [block];
  if (end - start < kMinBlockDuration) return [];
  const firstFrame = msToFrame(start - block.startTimeMilis);
  return [
    {
      ...block,
      id: nanoid(),
      startTimeMilis: start,
      durationMilis: end - start,
      // An effect would start over, so the part keeps its light but not its name.
      effectId: block.effectId === 0 ? 0 : kImportedEffectId,
      effectData: block.effectData.slice(firstFrame, firstFrame + msToFrame(end - start))
    }
  ];
}

/** Keeps only what is between two times. Blocks that reach across are cut. */
export const cropBlocks = (items: GlyphStore, from: number, to: number) =>
  mapRows(items, (row) => row.flatMap((block) => cropBlock(block, from, to)));

const isNumber = (value: unknown) => typeof value === 'number' && value >= 0;

function isGlyphBlock(value: unknown): value is GlyphBlock {
  if (typeof value !== 'object' || value === null) return false;
  const block = value as Record<string, unknown>;
  return (
    typeof block.id === 'string' &&
    typeof block.isSelected === 'boolean' &&
    Array.isArray(block.effectData) &&
    [
      block.glyphId,
      block.startTimeMilis,
      block.durationMilis,
      block.startingBrightness,
      block.effectId
    ].every(isNumber)
  );
}

/** Checks a project file, which people may have edited by hand. */
export const isGlyphStore = (value: unknown): value is GlyphStore =>
  typeof value === 'object' &&
  value !== null &&
  Object.values(value).every((row) => Array.isArray(row) && row.every(isGlyphBlock));
