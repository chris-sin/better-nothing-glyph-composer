import type { Page } from '@playwright/test';
import { audioFixture, chooseDevice, expect, openEditor, test } from './fixtures';

async function openNP3(page: Page) {
  await page.goto('/np3');
  await expect(page.getByRole('heading', { name: 'Video/Audio to Glyph Matrix' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

async function loadAudio(page: Page) {
  await openNP3(page);
  await page.locator('#video-upload').setInputFiles(audioFixture);
  await expect(page.getByRole('main').getByRole('heading', { name: 'Audio Presets' })).toBeVisible({
    timeout: 20_000
  });
  await expect(page.getByLabel('Save video')).toBeEnabled({ timeout: 20_000 });
}

async function pickPreset(page: Page) {
  await page.locator('.grid > button.h-24').first().click();
  await expect(page.getByText('Active', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Save video')).toBeEnabled({ timeout: 20_000 });
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0);
}

test('landing page looks right', async ({ page }) => {
  await openNP3(page);
  await expect(page).toHaveScreenshot('np3-landing.png', { fullPage: true });
});

test('is reached from the device select and goes back', async ({ page }) => {
  await openEditor(page);
  await page.getByRole('combobox').first().click();
  await page.getByRole('option', { name: 'Phone (3) [Beta]' }).click();
  await expect(page).toHaveURL(/\/np3$/);
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('button', { name: 'Load Audio' })).toBeVisible();
  await chooseDevice(page, 'Phone (2)');
});

test('audio loads into the matrix editor', async ({ page }) => {
  await loadAudio(page);
  await expect(page).toHaveScreenshot('np3-audio-loaded.png');
});

test('effect settings popover opens and its sliders respond', async ({ page }) => {
  await loadAudio(page);
  await pickPreset(page);
  await page.getByRole('button', { name: 'Effect Settings' }).click();
  const popover = page.getByRole('dialog');
  await expect(popover.getByText('Sensitivity', { exact: true })).toBeVisible();
  await expect(popover).toHaveScreenshot('np3-effect-popover.png');
  const slider = popover.getByRole('slider').first();
  const before = Number(await slider.getAttribute('aria-valuenow'));
  await slider.focus();
  await page.keyboard.press('ArrowLeft');
  await expect
    .poll(async () => Number(await slider.getAttribute('aria-valuenow')))
    .toBeLessThan(before);
});

test('dot matrix settings panel slides in and out', async ({ page }) => {
  await loadAudio(page);
  const heading = page.getByRole('heading', { name: 'Dot Matrix Settings' });
  await expect(heading).not.toBeInViewport();
  await page.getByLabel('Open dot matrix settings').click();
  await expect(heading).toBeInViewport({ ratio: 1 });
  await expect(page.locator('div.w-80.fixed')).toHaveScreenshot('np3-dot-matrix-settings.png');
  const invert = page.getByRole('switch', { name: 'Invert colors' });
  await invert.click();
  await expect(invert).toBeChecked();
});

test('all-effects preview and advanced editor open', async ({ page }) => {
  await loadAudio(page);
  await pickPreset(page);
  await page.getByLabel('Open Advanced Editor').click();
  const advanced = page.getByRole('heading', { name: 'Advanced Video Editor' });
  await expect(advanced).toBeVisible();
  await expect(page).toHaveScreenshot('np3-advanced-editor.png', {
    mask: [page.locator('canvas')]
  });
  await advanced.locator('..').getByRole('button').click();
  await expect(advanced).toBeHidden();
  await page.getByLabel('All Effects Preview').click();
  await expect(page.getByRole('heading', { name: 'All Effects Preview' })).toBeVisible();
});

test('saving downloads an .ogg using the chosen filename', async ({ page }) => {
  await loadAudio(page);
  await pickPreset(page);
  await page.getByLabel('Output Filename').fill('my tone');
  await expect(page.getByLabel('Output Filename')).toHaveValue('my_tone');
  const download = page.waitForEvent('download');
  await page.getByLabel('Save video').click();
  expect((await download).suggestedFilename()).toMatch(/^my_tone.*\.ogg$/);
});
