import type { Page } from '@playwright/test';
import { chooseDevice, expect, openEditor, test } from './fixtures';
import { loadAudio, openNP3, pickEffect, saveAndReadRows, settingsOf, waitForFrames } from './np3';

const videoFixture = 'src/__tests__/fixtures/half-white.webm';

test('landing page looks right', async ({ page }) => {
  await openNP3(page);
  await expect(page).toHaveScreenshot('np3-landing.png', { fullPage: true });
});

test('is reached from the phone switcher and goes back', async ({ page }) => {
  await openEditor(page);
  await page.getByRole('radio', { name: 'Phone (3)' }).click();
  await expect(page).toHaveURL(/\/np3$/);
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.getByRole('button', { name: 'Choose a song' })).toBeVisible();
  await chooseDevice(page, 'Phone (2)');
});

test('audio loads into the matrix editor', async ({ page }) => {
  await loadAudio(page);
  await expect(page).toHaveScreenshot('np3-audio-loaded.png');
});

test('sliders respond to the keyboard and can be reset one by one', async ({ page }) => {
  await loadAudio(page);
  await pickEffect(page);
  const settings = settingsOf(page);
  await expect(settings).toHaveScreenshot('np3-effect-settings.png');
  const slider = settings.getByRole('slider', { name: 'Sensitivity' });
  const reset = settings.getByRole('button', { name: 'Reset Sensitivity' });
  const initial = (await slider.getAttribute('aria-valuenow'))!;
  await expect(reset).toBeHidden();
  await slider.press('ArrowLeft');
  await slider.press('ArrowLeft');
  await expect(slider).toHaveAttribute('aria-valuenow', String(Number(initial) - 0.02));
  await reset.click();
  await expect(slider).toHaveAttribute('aria-valuenow', initial);
  await expect(reset).toBeHidden();
});

test('dragging a slider near its initial value lands on it', async ({ page }) => {
  await loadAudio(page);
  await pickEffect(page);
  const slider = settingsOf(page).getByRole('slider', { name: 'Sensitivity' });
  const initial = (await slider.getAttribute('aria-valuenow'))!;
  await slider.scrollIntoViewIfNeeded();
  const { x, y, width, height } = (await slider.boundingBox())!;
  const [middleX, middleY] = [x + width / 2, y + height / 2];
  await page.mouse.move(middleX, middleY);
  await page.mouse.down();
  await page.mouse.move(middleX + 60, middleY);
  await expect(slider).not.toHaveAttribute('aria-valuenow', initial);
  await page.mouse.move(middleX + 4, middleY);
  await expect(slider).toHaveAttribute('aria-valuenow', initial);
  await page.mouse.up();
});

test('settings that have no effect are hidden', async ({ page }) => {
  await loadAudio(page);
  await pickEffect(page);
  const settings = settingsOf(page);
  await settings.getByRole('switch', { name: 'React to music' }).click();
  await expect(settings.getByText('Sensitivity', { exact: true })).toBeHidden();
  await settings.getByRole('button', { name: 'Reset all' }).click();
  await expect(settings.getByText('Sensitivity', { exact: true })).toBeVisible();
});

test('shared settings stay when flipping to the next effect, its own do not', async ({ page }) => {
  await loadAudio(page);
  await pickEffect(page);
  const settings = settingsOf(page);
  const valueOf = (name: string) =>
    settings.getByRole('slider', { name }).getAttribute('aria-valuenow');
  await settings.getByRole('slider', { name: 'Brightness' }).press('Home');
  await settings.getByRole('slider', { name: 'Sensitivity' }).press('Home');
  await settings.getByRole('button', { name: 'Next effect' }).click();
  await expect(page.locator('[data-effect="beatmonitor"]')).toHaveAttribute(
    'aria-pressed',
    'false'
  );
  expect(await valueOf('Brightness')).toBe('0.1');
  expect(await valueOf('Sensitivity')).toBe('0.5');
  await settings.getByRole('button', { name: 'Previous effect' }).click();
  await expect(page.locator('[data-effect="beatmonitor"]')).toBeInViewport();
  expect(await valueOf('Sensitivity')).toBe('0');
});

test('the light comes in and goes out in the exported file', async ({ page }) => {
  await loadAudio(page);
  await pickEffect(page, 'checkerboard');
  const settings = settingsOf(page);
  for (const [name, option] of [
    ['In', 'Fade'],
    ['Out', 'Iris']
  ]) {
    await settings.getByRole('combobox', { name, exact: true }).click();
    await page.getByRole('option', { name: option, exact: true }).click();
    await expect(page.getByRole('option')).toHaveCount(0);
  }
  await waitForFrames(page);
  const rows = await saveAndReadRows(page);
  const light = rows.map((row) => row.reduce((sum, level) => sum + level, 0));
  expect(light[0]).toBe(0);
  expect(light.at(-1)).toBe(0);
  expect(light[Math.floor(rows.length / 2)]).toBeGreaterThan(0);
  await settings.getByRole('button', { name: 'Play Out' }).click();
  await expect(page.getByLabel('Pause playback')).toBeVisible();
});

test('typed text and its font show up in the export', async ({ page }) => {
  await loadAudio(page);
  await pickEffect(page, 'text-letters');
  const rows = [await saveAndReadRows(page)];
  await page.getByLabel('Text to show').fill('O');
  await expect(page.getByLabel('Save video')).toBeDisabled();
  await waitForFrames(page);
  rows.push(await saveAndReadRows(page));

  await page.getByRole('button', { name: 'Ndot', exact: true }).click();
  await expect(page.getByLabel('Save video')).toBeDisabled();
  await waitForFrames(page);
  rows.push(await saveAndReadRows(page));

  const pictures = rows.map((frames) => frames[30].join());
  expect(new Set(pictures).size).toBe(3);
  // An O is hollow: lit around the middle, dark in it.
  expect(rows[1][30][12 * 25 + 12]).toBe(0);
  expect(Math.max(...rows[1][30])).toBeGreaterThan(1000);
});

test.describe('effect browser', () => {
  const tiles = (page: Page) => page.locator('[data-effect]');

  test('search waits for a pause in typing, and clearing shows everything at once', async ({
    page
  }) => {
    await loadAudio(page);
    const search = page.getByLabel('Search light effects');
    await expect(tiles(page)).toHaveCount(83);
    await search.pressSequentially('night drive', { delay: 20 });
    await expect(tiles(page)).toHaveCount(1);
    await expect(
      page.getByRole('group', { name: 'Effect categories' }).getByRole('button')
    ).toHaveCount(1);
    await search.fill('zzqx');
    await expect(page.getByText(/Nothing matches “zzqx”/)).toBeVisible();
    await page.getByRole('button', { name: 'Clear search' }).click();
    await expect(tiles(page)).toHaveCount(83, { timeout: 200 });
  });

  test('a category button jumps to its effects without scrolling the page', async ({ page }) => {
    await loadAudio(page);
    const scrolled = await page.evaluate(() => window.scrollY);
    await expect(page.locator('[data-effect="text-letters"]')).not.toBeInViewport();
    await page.getByRole('button', { name: 'Text', exact: true }).click();
    await expect(page.locator('[data-effect="text-letters"]')).toBeInViewport();
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
  });

  test('previews move as recorded loops, or follow the song when live', async ({ page }) => {
    await loadAudio(page);
    const picture = () =>
      page
        .locator('[data-effect="ripple"] canvas')
        .evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
    const moves = async () => {
      const seen = new Set<string>();
      for (let i = 0; i < 12; i++) {
        seen.add(await picture());
        await page.waitForTimeout(80);
      }
      return seen.size > 3;
    };
    await expect.poll(moves).toBe(true);
    await page.getByRole('switch', { name: 'Live previews' }).click();
    await expect.poll(moves).toBe(false);
    await page.getByLabel('Play video').click();
    await expect.poll(moves).toBe(true);
    await page.reload();
    await loadAudio(page);
    await expect(page.getByRole('switch', { name: 'Live previews' })).toBeChecked();
  });
});

test('album art comes from the song, or from a chosen picture', async ({ page }) => {
  await loadAudio(page, 'e2e/assets/cover.mp3');
  await pickEffect(page, 'cover-pulse');
  const halves = (rows: number[][]) => {
    const sum = (from: number, to: number) =>
      rows[20].reduce(
        (total, level, i) => (i % 25 >= from && i % 25 < to ? total + level : total),
        0
      );
    return { left: sum(0, 10), right: sum(15, 25) };
  };
  const fromSong = halves(await saveAndReadRows(page));
  expect(fromSong.left).toBeGreaterThan(10 * fromSong.right);

  await page.getByLabel(/Choose a picture/).setInputFiles('e2e/assets/cover-right.png');
  await waitForFrames(page);
  const chosen = halves(await saveAndReadRows(page));
  expect(chosen.right).toBeGreaterThan(10 * chosen.left);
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

test('advanced editor opens', async ({ page }) => {
  await loadAudio(page);
  await pickEffect(page);
  await page.getByLabel('Open Advanced Editor').click();
  const advanced = page.getByRole('heading', { name: 'Advanced Video Editor' });
  await expect(advanced).toBeVisible();
  await expect(page).toHaveScreenshot('np3-advanced-editor.png');
  await advanced.locator('..').getByRole('button').click();
  await expect(advanced).toBeHidden();
});

test('saving downloads an .ogg using the chosen filename', async ({ page }) => {
  await loadAudio(page);
  await pickEffect(page);
  await page.getByLabel('Output Filename').fill('my tone');
  await expect(page.getByLabel('Output Filename')).toHaveValue('my_tone');
  const download = page.waitForEvent('download');
  await page.getByLabel('Save video').click();
  expect((await download).suggestedFilename()).toMatch(/^my_tone.*\.ogg$/);
});

test.describe('playback', () => {
  const playButton = (page: Page) => page.getByLabel('Play video');
  const pauseButton = (page: Page) => page.getByLabel('Pause playback');
  const currentFrame = async (page: Page) =>
    Number((await page.getByText(/^Current frame: \d+$/).textContent())?.replace(/\D/g, ''));

  test('Space plays right after upload, and seeking or stepping does not stop it', async ({
    page
  }) => {
    await loadAudio(page);
    await page.keyboard.press('Space');
    await expect(pauseButton(page)).toBeVisible();
    await expect.poll(() => currentFrame(page)).toBeGreaterThan(5);

    await page.getByLabel('Next frame').click();
    await page.waitForTimeout(300);
    await expect(pauseButton(page)).toBeVisible();

    await page.locator('input[type=range][max="100"]').fill('50');
    await expect.poll(() => currentFrame(page)).toBeGreaterThan(155);
    await expect(pauseButton(page)).toBeVisible();
  });

  test('changing the effect keeps the position', async ({ page }) => {
    await loadAudio(page);
    await page.locator('input[type=range][max="100"]').fill('50');
    await expect.poll(() => currentFrame(page)).toBeGreaterThan(140);
    await pickEffect(page);
    expect(await currentFrame(page)).toBeGreaterThan(140);
  });

  test('typing in the filename does not trigger shortcuts', async ({ page }) => {
    await loadAudio(page);
    const filename = page.getByLabel('Output Filename');
    await filename.fill('ab');
    await filename.press('ArrowLeft');
    await filename.press('Space');
    await expect(filename).toHaveValue('a_b');
    await expect(playButton(page)).toBeVisible();
    expect(await currentFrame(page)).toBe(0);
  });
});

test('Ctrl+S uses the filename as it is now', async ({ page }) => {
  await loadAudio(page);
  await pickEffect(page);
  await page.getByLabel('Output Filename').fill('renamed');
  const download = page.waitForEvent('download');
  await page.keyboard.press('Control+s');
  expect((await download).suggestedFilename()).toMatch(/^renamed_/);
});

test('refuses to save audio without an effect', async ({ page }) => {
  await loadAudio(page);
  let downloads = 0;
  page.on('download', () => downloads++);
  await page.getByLabel('Save video').click();
  await expect(page.getByText('Pick a light effect before saving')).toBeVisible();
  expect(downloads).toBe(0);
});

test('the saved file holds graded brightness for every frame', async ({ page }) => {
  await loadAudio(page);
  await pickEffect(page, 'spinny');
  const rows = await saveAndReadRows(page);
  expect(rows.length).toBeGreaterThan(290);
  expect(rows.every((row) => row.length === 625)).toBe(true);
  expect(rows.every((row) => row[0] === 0 && row[624] === 0)).toBe(true);
  const levels = new Set(rows.flat());
  expect(Math.max(...levels)).toBeLessThanOrEqual(4095);
  expect(levels.size).toBeGreaterThan(50);
});

test('closing while an effect is being drawn stays closed', async ({ page }) => {
  await loadAudio(page);
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('[data-effect]')!.click();
    setTimeout(() => document.querySelector<HTMLElement>('[aria-label="Close video"]')!.click(), 0);
  });
  await expect(page.locator('#video-upload')).toBeAttached();
  await page.waitForTimeout(1500);
  await expect(page.locator('#video-upload')).toBeAttached();
});

test('an unreadable file reports an error and can be retried', async ({ page }) => {
  await openNP3(page);
  const broken = { name: 'broken.mp3', mimeType: 'audio/mpeg', buffer: Buffer.from('not audio') };
  await page.locator('#video-upload').setInputFiles(broken);
  await expect(page.getByText('Failed to process audio file')).toBeVisible();
  await expect(page.locator('#video-upload')).toBeEnabled();
  expect(await page.locator('#video-upload').inputValue()).toBe('');
});

test('Escape closes the advanced editor', async ({ page }) => {
  await loadAudio(page);
  await page.getByLabel('Open Advanced Editor').click();
  const heading = page.getByRole('heading', { name: 'Advanced Video Editor' });
  await expect(heading).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(heading).toBeHidden();
});

test('a video is cropped, previewed and exported', async ({ page }) => {
  await openNP3(page);
  await page.locator('#video-upload').setInputFiles(videoFixture);
  // 96x64, so a full-height circle covers x = 16..80 and the white half ends in the middle.
  await expect(page.getByText('Original dimensions: 96 × 64')).toBeVisible();
  await page.locator('input[type=range][min="10"]').fill('32');
  await page.getByRole('button', { name: 'Apply Crop' }).click();
  await expect(page.getByLabel('Save video')).toBeEnabled({ timeout: 30_000 });
  await expect(page.getByText(/Video: 60 frames, 1\.0s/)).toBeVisible();

  const rows = await saveAndReadRows(page);
  expect(rows).toHaveLength(60);
  const middle = rows[30].slice(12 * 25, 13 * 25);
  expect(Math.min(...middle.slice(0, 11))).toBeGreaterThan(3500);
  expect(Math.max(...middle.slice(14))).toBe(0);
});
