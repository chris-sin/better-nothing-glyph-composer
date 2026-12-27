import type { Route } from '@playwright/test';
import { writeFileSync } from 'fs';
import { addBlock, blocks, expect, loadAudio, openEditor, test } from './fixtures';

const FFMPEG_CORE = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm/*';

test('a failed FFmpeg download offers a retry that works', async ({ page }) => {
  const goOffline = (route: Route) => route.abort();
  await page.route(FFMPEG_CORE, goOffline);
  await openEditor(page);
  const retry = page.getByRole('button', { name: 'Try again' });
  await expect(retry).toBeVisible();

  await page.unroute(FFMPEG_CORE, goOffline);
  await retry.click();
  await expect(retry).toBeHidden();
  await loadAudio(page);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.ogg$/);
});

test('a failed save reports it, keeps the blocks and can be repeated', async ({ page }) => {
  await openEditor(page);
  await loadAudio(page);
  await addBlock(page, 0, 100);
  // Saving reads the audio first, so making that fail breaks it halfway.
  await page.evaluate(() => {
    const original = FileReader.prototype.readAsArrayBuffer;
    FileReader.prototype.readAsArrayBuffer = function () {
      FileReader.prototype.readAsArrayBuffer = original;
      throw new Error('Simulated failure');
    };
  });

  await page.getByRole('button', { name: 'Export' }).click();
  await expect(page.getByText('Could not save')).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(blocks(page)).toHaveCount(1);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  expect((await download).suggestedFilename()).toMatch(/\.ogg$/);
});

test('unreadable audio reports an error and another file can be opened', async ({
  page
}, testInfo) => {
  const broken = testInfo.outputPath('broken.mp3');
  writeFileSync(broken, 'not audio');
  await openEditor(page);
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose a song' }).click();
  await (await chooser).setFiles(broken);
  await expect(page.getByText('Could not open this file')).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();

  // The message covers the button, and stays for as long as the pointer rests on it.
  await page.mouse.move(0, 0);
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0);
  await loadAudio(page);
});
