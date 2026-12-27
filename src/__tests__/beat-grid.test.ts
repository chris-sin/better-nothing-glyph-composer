import { expect, it } from 'vitest';
import { detectBeatGrid } from '@/lib/audio_detection/beat_grid';

const kRate = 8000;

/** Drum hits at `bpm`, the first one after `offset` seconds. */
function drums(bpm: number, offset: number, seconds: number) {
  const beat = 60 / bpm;
  return Float32Array.from({ length: seconds * kRate }, (_, i) => {
    const time = i / kRate - offset;
    if (time < 0) return 0;
    const sinceHit = time % beat;
    return 0.8 * Math.sin(2 * Math.PI * 150 * sinceHit) * Math.exp(-sinceHit * 30);
  });
}

it.each([
  [90, 0.2],
  [124, 0],
  [128, 0.33],
  [97.5, 0.1]
])('finds %d BPM and where the beat falls', (bpm, offset) => {
  const grid = detectBeatGrid(drums(bpm, offset, 20), kRate)!;
  expect(grid.bpm).toBeCloseTo(bpm, 0);
  const beat = 60_000 / bpm;
  const error = (((grid.offset - offset * 1000) % beat) + beat) % beat;
  expect(Math.min(error, beat - error)).toBeLessThan(25);
});

it('reports no beat in silence or a steady tone', () => {
  expect(detectBeatGrid(new Float32Array(10 * kRate), kRate)).toBeNull();
  const tone = Float32Array.from({ length: 10 * kRate }, (_, i) => Math.sin(i / 5));
  expect(detectBeatGrid(tone, kRate)).toBeNull();
});
