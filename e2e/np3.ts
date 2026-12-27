import type { Page } from '@playwright/test';
import { readFile } from 'fs/promises';
import { inflateSync } from 'zlib';
import { audioFixture, expect } from './fixtures';

export async function openNP3(page: Page) {
  await page.goto('/np3');
  await expect(page.getByRole('heading', { name: 'Video/Audio to Glyph Matrix' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

export async function loadAudio(page: Page, file = audioFixture) {
  await openNP3(page);
  await page.locator('#video-upload').setInputFiles(file);
  await expect(page.getByRole('region', { name: 'Light effects' })).toBeVisible({
    timeout: 20_000
  });
  await expect(page.getByLabel('Save video')).toBeEnabled({ timeout: 20_000 });
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0);
}

export const settingsOf = (page: Page) => page.getByRole('region', { name: 'Effect settings' });

/** Waits until the frames are drawn with the latest settings. */
export async function waitForFrames(page: Page) {
  await expect(page.getByLabel('Save video')).toBeEnabled({ timeout: 20_000 });
}

/** Picks an effect by its id, as in `src/np3/effects/`. */
export async function pickEffect(page: Page, id = 'beatmonitor') {
  const tile = page.locator(`[data-effect="${id}"]`);
  await tile.click();
  await expect(tile).toHaveAttribute('aria-pressed', 'true');
  await waitForFrames(page);
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0);
}

/** Saves the ringtone and returns the brightness of every pixel, one row per frame. */
export async function saveAndReadRows(page: Page): Promise<number[][]> {
  const download = page.waitForEvent('download');
  await page.getByLabel('Save video').click();
  return readGlyphRows(await readFile(await (await download).path()));
}

/** Reads the AUTHOR tag out of an Ogg file the way the Composer app does, without FFmpeg. */
function readGlyphRows(file: Buffer): number[][] {
  const pages: Buffer[] = [];
  for (let at = 0; at < file.length;) {
    const segments = file[at + 26];
    const body = at + 27 + segments;
    const size = file.subarray(at + 27, body).reduce((sum, length) => sum + length, 0);
    pages.push(file.subarray(body, body + size));
    at = body + size;
  }
  const stream = Buffer.concat(pages);
  const tag = stream.indexOf('AUTHOR=');
  const length = stream.readUInt32LE(tag - 4);
  const encoded = stream.toString('latin1', tag + 'AUTHOR='.length, tag + length);
  return inflateSync(Buffer.from(encoded, 'base64'))
    .toString()
    .split('\r\n')
    .map((row) => row.replace(/,$/, '').split(',').map(Number));
}
