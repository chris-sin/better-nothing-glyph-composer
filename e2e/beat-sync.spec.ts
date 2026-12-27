import { readFileSync } from 'fs';
import path from 'path';
import { expect, test } from './fixtures';
import { loadMatrixSong, pickEffect, saveAndReadRows } from './matrix';

const ASSETS = path.join(process.cwd(), 'e2e/assets');
const FPS = 60;
const WINDOW = 4;

type Theme = { hits: Record<'kick' | 'snare' | 'hat', number[]> };
const themes: Record<string, Theme> = JSON.parse(
  readFileSync(path.join(ASSETS, 'themes.json'), 'utf8')
);

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

/** How much brighter the frames after each hit are than those before it, `shift` frames later. */
function brightnessJump(brightness: number[], hits: number[], shift: number): number {
  const jumps = hits.map((seconds) => {
    const frame = Math.floor(seconds * FPS) + shift;
    const [before, after] = [frame - WINDOW, frame].map((start) =>
      mean(brightness.slice(start, start + WINDOW))
    );
    return after - before;
  });
  return mean(jumps);
}

for (const [name, { hits }] of Object.entries(themes)) {
  test(`${name}: the exported light jumps on the drum hits`, async ({ page }) => {
    await loadMatrixSong(page, path.join(ASSETS, `${name}.mp3`));
    await pickEffect(page, 'ripple');
    const brightness = (await saveAndReadRows(page)).map(mean);

    const end = brightness.length / FPS;
    const drums = [...new Set([...hits.kick, ...hits.snare])].filter(
      (t) => t > 0.3 && t < end - 0.3
    );
    const shifts = Array.from({ length: 13 }, (_, i) => i - 6);
    const jumps = shifts.map((shift) => brightnessJump(brightness, drums, shift));
    const bestShift = shifts[jumps.indexOf(Math.max(...jumps))];

    expect(Math.max(...jumps)).toBeGreaterThan(0.4 * mean(brightness));
    expect(Math.abs(bestShift), 'frames between sound and light').toBeLessThanOrEqual(1);
  });
}
