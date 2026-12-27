import { readFile } from 'fs/promises';
import type { Page } from '@playwright/test';
import { audioFixture, expect } from './fixtures';
import { readGlyphRows } from './glyph_file';

export const PHONES = [
  { name: 'Phone (3)', path: '/np3', size: 25 },
  { name: 'Phone (4a) Pro', path: '/np4a-pro', size: 13 }
] as const;

const exportButton = (page: Page) => page.getByRole('button', { name: /^Export/ });
export const settingsOf = (page: Page) => page.getByRole('region', { name: 'Effect settings' });
export const surfaceOf = (page: Page) => page.getByTestId('drawing-surface');
export const playButton = (page: Page) => page.getByLabel('Toggle play or pause button');

export async function openMatrix(page: Page, path = '/np3') {
  await page.goto(path);
  await expect(page.getByRole('region', { name: 'Light effects' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByText('preview of the effect')).toBeVisible();
}

export async function pickSong(
  page: Page,
  file: string | { name: string; mimeType: string; buffer: Buffer }
) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: /Drop a song|Replace/ }).click();
  await (await chooser).setFiles(file);
}

/** Waits until the frames are drawn with the latest settings. */
export async function waitForFrames(page: Page) {
  await expect(exportButton(page)).toBeEnabled({ timeout: 20_000 });
}

export async function loadMatrixSong(page: Page, file = audioFixture, path = '/np3') {
  await openMatrix(page, path);
  await pickSong(page, file);
  await page.getByRole('dialog').getByRole('button', { name: 'Continue' }).click();
  await waitForFrames(page);
}

/** Picks an effect by its id, as in `src/matrix/effects/`. */
export async function pickEffect(page: Page, id = 'beatmonitor') {
  const tile = page.locator(`[data-effect="${id}"]`);
  await tile.click();
  await expect(tile).toHaveAttribute('aria-pressed', 'true');
  await waitForFrames(page);
}

/** Exports the ringtone and gives its file. */
export async function exportTone(page: Page) {
  const download = page.waitForEvent('download');
  await exportButton(page).click();
  const file = await download;
  await page.getByRole('button', { name: 'Done' }).click();
  return { name: file.suggestedFilename(), path: await file.path() };
}

/** The exported brightness of every pixel, one row per frame. */
export const saveAndReadRows = async (page: Page): Promise<number[][]> =>
  readGlyphRows(await readFile((await exportTone(page)).path));

export const openDrawing = (page: Page) => page.getByRole('radio', { name: 'Draw frames' }).click();

/** Drags from the middle of one LED to that of another. */
export async function drawLine(
  page: Page,
  size: number,
  from: [col: number, row: number],
  to: [col: number, row: number],
  button: 'left' | 'right' = 'left'
) {
  const { x, y, width } = (await surfaceOf(page).boundingBox())!;
  const at = ([col, row]: [number, number]) =>
    [x + ((col + 0.5) / size) * width, y + ((row + 0.5) / size) * width] as const;
  await page.mouse.move(...at(from));
  await page.mouse.down({ button });
  await page.mouse.move(...at(to), { steps: 4 });
  await page.mouse.up({ button });
}
