import { test as base, expect, type FileChooser, type Page } from '@playwright/test';
import path from 'path';

const root = process.cwd();
export const audioFixture = path.join(root, 'e2e/assets/beeps.mp3');
const ffmpegCoreDir = path.join(root, 'node_modules/@ffmpeg/core/dist/esm');

export const test = base.extend<{ failOnPageErrors: void; isFirstVisit: boolean }>({
  isFirstVisit: [false, { option: true }],
  page: async ({ page, isFirstVisit }, use) => {
    // The tour would cover the page.
    if (!isFirstVisit) {
      await page.addInitScript(() => {
        localStorage.setItem('hasSeenTour', 'true');
        localStorage.setItem('hasSeenMatrixTour', 'true');
      });
    }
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
  await expect(page.getByRole('button', { name: 'Choose a song' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

export async function chooseDevice(page: Page, name: string) {
  const option = page.getByRole('radio', { name, exact: true });
  await option.click();
  await expect(option).toBeChecked();
}

export async function openAudioPopup(
  page: Page,
  file: Parameters<FileChooser['setFiles']>[0] = audioFixture
) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: /Choose a song|Replace/ }).click();
  await (await chooser).setFiles(file);
  const dialog = page.getByRole('dialog', { name: 'Trim your song' });
  await expect(dialog.getByRole('slider', { name: 'End' })).toBeVisible();
  // It grows while it opens, so positions measured before the end would be wrong.
  await dialog.evaluate((element) =>
    Promise.all(element.getAnimations().map(({ finished }) => finished))
  );
  return dialog;
}

export async function loadAudio(page: Page, file = audioFixture) {
  const dialog = await openAudioPopup(page, file);
  await dialog.getByRole('button', { name: 'Continue' }).click();
  await expect(dialog).toBeHidden();
  // The editor only accepts blocks once the audio duration is known.
  await expect(page.getByLabel('Toggle play or pause button')).toBeEnabled();
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0);
}

export const rows = (page: Page) => page.getByTitle('Double tap to add a new glyph block');
export const blocks = (page: Page) => page.locator('[data-drag-handler="true"]');

/** The blocks of one row. All blocks are in one layer, so their order in the page means nothing. */
export const inZone = (page: Page, zone: number) =>
  page.locator(`[data-zone="${zone}"] [data-drag-handler]`);

export const openTab = (page: Page, name: 'Create' | 'Auto' | 'Settings' | 'Help') =>
  page.getByRole('tab', { name }).click();

/** Double-clicks a timeline row, `x` pixels from the left edge. */
export async function addBlock(page: Page, row: number, x: number) {
  const before = await blocks(page).count();
  await rows(page)
    .nth(row)
    .dblclick({ position: { x, y: 20 } });
  await expect(blocks(page)).toHaveCount(before + 1);
}

/** Clicks the waveform, `x` pixels from the start of the song. */
export const movePlayhead = (page: Page, x: number) =>
  page.locator('[data-waveform]').click({ position: { x, y: 50 } });

export async function openMoreMenu(page: Page, item: string | RegExp) {
  await page.locator('[role="menubar"] [role="menuitem"]').click();
  await page.getByRole('menuitem', { name: item }).click();
}
