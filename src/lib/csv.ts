import { nanoid } from 'nanoid';
import { kMaxBrightness, kTimeStepMilis } from './consts';
import { kImportedEffectId } from './effects';
import { blockEnd, brightnessAt } from './blocks';
import type { GlyphBlock, GlyphStore } from './glyph_model';
import { msToFrame } from './time';

/** This many dark frames in a row end a block. */
const kMaxDarkFrames = 3;
/** A brightness jump this large starts a new block. */
const kSplitThreshold = 3096;

/** Light data as Nothing stores it: one row per frame, one column per zone. */
export function generateCSV(items: GlyphStore, durationMilis: number): string | undefined {
  const rowCount = msToFrame(durationMilis);
  if (rowCount < 1) return;

  const zones = Object.values(items);
  const frames = Array.from({ length: rowCount }, () => new Array<number>(zones.length).fill(0));

  zones.forEach((blocks: GlyphBlock[], zone) => {
    for (const block of blocks) {
      const start = msToFrame(block.startTimeMilis);
      const end = Math.min(msToFrame(blockEnd(block)), rowCount);
      for (let frame = start; frame < end; frame++) {
        const brightness = Math.round(brightnessAt(block, frame - start) || 0);
        frames[frame][zone] = Math.min(Math.max(brightness, 0), kMaxBrightness);
      }
    }
  });

  return frames.join(',\r\n') + ',';
}

/** Every row must have the same number of whole, non-negative values and end with a comma. */
export function validateCSV(csv: string): boolean {
  const rows = csv.trim().split(/\r?\n/);
  const columns = rows[0].split(',').length;
  return rows.every((row) => /^(\d+,)+$/.test(row) && row.split(',').length === columns);
}

function parseCSV(csv: string): number[][] {
  return csv
    .trim()
    .split('\n')
    .map((row) =>
      row
        .split(',')
        .filter((cell) => cell.trim() !== '')
        .map((cell) => parseInt(cell, 10) || 0)
    );
}

/** Reads the block that starts at `start`, including short dark gaps inside it. */
function readBlock(values: number[], start: number): number[] {
  const data = [values[start]];
  let dark = 0;
  for (let i = start + 1; i < values.length && dark < kMaxDarkFrames; i++) {
    if (values[i] === 0) {
      dark++;
      continue;
    }
    if (Math.abs(values[i] - values[i - 1]) >= kSplitThreshold) break;
    data.push(...new Array<number>(dark).fill(0), values[i]);
    dark = 0;
  }
  return data;
}

/** Rebuilds blocks from light data. The original effects can't be recovered. */
export function framesToBlocks(frames: number[][]): GlyphStore {
  return Object.fromEntries(
    frames[0].map((_, zone) => {
      const values = frames.map((frame) => frame[zone] ?? 0);
      const blocks: GlyphBlock[] = [];
      for (let i = 0; i < values.length; i++) {
        if (values[i] <= 0) continue;
        const effectData = readBlock(values, i);
        blocks.push({
          id: nanoid(),
          glyphId: zone,
          startTimeMilis: i * kTimeStepMilis,
          durationMilis: effectData.length * kTimeStepMilis,
          startingBrightness: values[i],
          isSelected: false,
          effectId: kImportedEffectId,
          effectData
        });
        i += effectData.length - 1;
      }
      return [zone, blocks];
    })
  );
}

export const csvToBlocks = (csv: string) => framesToBlocks(parseCSV(csv));
