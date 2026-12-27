import { describe, expect, it } from 'vitest';
import { createBlock, fitToAudio } from '@/lib/blocks';
import { csvToBlocks, framesToBlocks, generateCSV, validateCSV } from '@/lib/csv';
import { encodeGlyphData, restoreGlyphs } from '@/lib/glyph_codec';
import { kTimeStepMilis } from '@/lib/consts';
import { msToFrame } from '@/lib/time';

const column = (values: number[]) => framesToBlocks(values.map((value) => [value]))[0];
const block = (glyphId: number, start: number, duration: number, effectId = 0) =>
  createBlock({
    glyphId,
    startTimeMilis: start,
    durationMilis: duration,
    startingBrightness: 2000,
    effectId
  });

describe('reading light data', () => {
  it('keeps short dark gaps inside a block', () => {
    expect(column([1000, 1000, 0, 0, 1000, 1000]).map((b) => b.effectData)).toEqual([
      [1000, 1000, 0, 0, 1000, 1000]
    ]);
  });

  it('splits at long dark gaps and at sudden jumps', () => {
    expect(column([9, 9, 0, 0, 0, 9]).map((b) => b.effectData)).toEqual([[9, 9], [9]]);
    expect(column([10, 10, 4095]).map((b) => b.effectData)).toEqual([[10, 10], [4095]]);
  });
});

describe('writing light data', () => {
  const items = { 0: [block(0, 0, 500, 1)], 1: [block(1, 200, 400, 5), block(1, 700, 200)], 2: [] };

  it('writes a row per frame and a column per zone, in the layout Nothing uses', () => {
    const csv = generateCSV({ 0: [block(0, 0, 20)], 1: [] }, 50.1)!;
    expect(csv).toBe('2000,0,\r\n0,0,\r\n0,0,');
    expect(validateCSV(csv)).toBe(true);
  });

  it('survives encoding, decoding and writing again', () => {
    const csv = generateCSV(items, 1000)!;
    const restored = restoreGlyphs(['not base64!', encodeGlyphData(csv)])!;
    expect(generateCSV(restored, 1000)).toBe(csv);
  });

  it('leaves no dark frame between touching blocks that start between two frames', () => {
    const csv = generateCSV({ 0: [block(0, 1015, 505), block(0, 1520, 505)] }, 3000)!;
    const lit = csv.split('\r\n').flatMap((row, frame) => (row === '2000,' ? [frame] : []));
    expect(lit).toEqual(Array.from({ length: 61 }, (_, i) => i + 60));
  });

  it('stays within the audio', () => {
    expect(generateCSV({ 0: [block(0, 900, 500)] }, 1000)!.split('\r\n')).toHaveLength(60);
    expect(generateCSV(items, 0)).toBeUndefined();
  });
});

it('only accepts complete CSVs', () => {
  expect(validateCSV('1,0,2,\r\n1,0,2,')).toBe(true);
  for (const csv of ['1,,2,', '1,2,\r\n1,', '1,-5,', '1,NaN,', '1.5,2,', 'eNoDAAAAAAE=', '']) {
    expect(validateCSV(csv), csv).toBe(false);
  }
});

it('finds the right frame for every frame time', () => {
  for (let frame = 0; frame < 25_000; frame++) {
    expect(msToFrame(frame * kTimeStepMilis)).toBe(frame);
  }
});

it('lines imported blocks up with audio that was trimmed at the start', () => {
  const rows = Array.from({ length: 60 }, (_, i) => `${i >= 10 && i < 40 ? i : 0},`);
  const fitted = fitToAudio(csvToBlocks(rows.join('\r\n')), Infinity, -20 * kTimeStepMilis);
  expect(fitted[0][0].startTimeMilis).toBe(0);
  expect(fitted[0][0].effectData).toEqual(Array.from({ length: 20 }, (_, i) => i + 20));
});
