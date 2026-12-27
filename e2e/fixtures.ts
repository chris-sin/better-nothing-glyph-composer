import { test as base, expect, type Page } from '@playwright/test';
import path from 'path';

const root = process.cwd();
export const audioFixture = path.join(root, 'e2e/fixtures/beeps.mp3');
const ffmpegCoreDir = path.join(root, 'node_modules/@ffmpeg/core/dist/esm');

export const test = base.extend<{ failOnPageErrors: void }>({
  page: async ({ page }, use) => {
    // The app downloads the FFmpeg core from unpkg. Serve the same version from node_modules.
    await page.route('https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm/*', (route) =>
      route.fulfill({
        path: path.join(ffmpegCoreDir, path.basename(new URL(route.request().url()).pathname)),
        headers: { 'access-control-allow-origin': '*' }
      })
    );
    await use(page);
  },
  failOnPageErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true }
  ]
});

export { expect };

export async function openEditor(page: Page) {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Load Audio' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

export async function chooseDevice(page: Page, name: string) {
  await page.getByRole('combobox').first().click();
  await page.getByRole('option', { name, exact: true }).click();
  await expect(page.getByRole('listbox')).toBeHidden();
}

export async function openAudioPopup(page: Page, file = audioFixture) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Load Audio' }).click();
  await (await chooser).setFiles(file);
  const dialog = page.getByRole('dialog', { name: 'Audio Editor' });
  await expect(dialog.getByText('End Time: 00:05')).toBeVisible();
  return dialog;
}

export async function loadAudio(page: Page, file = audioFixture) {
  const dialog = await openAudioPopup(page, file);
  await dialog.getByRole('button', { name: 'Continue' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByLabel('Toggle play or pause button')).toBeVisible();
  // The editor only accepts blocks once the audio duration is known.
  await expect
    .poll(async () => (await rows(page).first().boundingBox())?.width)
    .toBeGreaterThan(400);
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0);
}

export const rows = (page: Page) => page.getByTitle('Double tap to add a new glyph block');
export const blocks = (page: Page) => page.locator('[data-drag-handler="true"]');

/** Double-clicks a timeline row, `x` pixels from the left edge. */
export async function addBlock(page: Page, row: number, x: number) {
  const before = await blocks(page).count();
  await rows(page)
    .nth(row)
    .dblclick({ position: { x, y: 20 } });
  await expect(blocks(page)).toHaveCount(before + 1);
}

export async function openMoreMenu(page: Page, item: string | RegExp) {
  await page.locator('[role="menubar"] [role="menuitem"]').click();
  await page.getByRole('menuitem', { name: item }).click();
}
