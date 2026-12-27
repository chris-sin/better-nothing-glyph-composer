import { readFile } from 'fs/promises';
import type { Page } from '@playwright/test';
import { audioFixture, chooseDevice, expect, openEditor, openTab, test } from './fixtures';
import {
  exportTone,
  loadMatrixSong,
  openMatrix,
  PHONES,
  pickEffect,
  pickSong,
  playButton,
  saveAndReadRows,
  settingsOf,
  waitForFrames
} from './matrix';
import { readGlyphRows } from './glyph_file';

/** Counted from 1, as people see it. */
const currentFrame = async (page: Page) =>
  Number((await page.getByTestId('frame-number').textContent())?.replace(/\D/g, ''));

const videoFixture = 'src/__tests__/fixtures/half-white.webm';

for (const { name, path } of PHONES) {
  test(`the ${name} editor looks right`, async ({ page }) => {
    await openMatrix(page, path);
    await waitForPreviews(page);
    await expect(page).toHaveScreenshot(`${path.slice(1)}-empty.png`, {
      mask: [page.locator('[data-effect] canvas')]
    });
  });
}

/** Clips are recorded one after another. The first ones are enough. */
async function waitForPreviews(page: Page) {
  await expect(page.locator('[data-effect] canvas').first()).toBeVisible();
}

test('the phone switcher moves between both editors, and the matrix phones share a song', async ({
  page
}) => {
  await openEditor(page);
  await chooseDevice(page, 'Phone (3)');
  await expect(page).toHaveURL(/\/np3$/);
  await pickSong(page, audioFixture);
  await page.getByRole('dialog').getByRole('button', { name: 'Continue' }).click();
  await waitForFrames(page);
  await chooseDevice(page, 'Phone (4a) Pro');
  await expect(page).toHaveURL(/\/np4a-pro$/);
  await expect(page.getByRole('button', { name: 'Replace' })).toBeVisible();
  await waitForFrames(page);
  expect((await saveAndReadRows(page))[0]).toHaveLength(169);
  await chooseDevice(page, 'Phone (2)');
  await expect(page.getByRole('button', { name: 'Choose a song' })).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Phone (2)', exact: true })).toBeChecked();
});

test('sliders respond to the keyboard and can be reset one by one', async ({ page }) => {
  await loadMatrixSong(page);
  await pickEffect(page);
  const settings = settingsOf(page);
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
  await loadMatrixSong(page);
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
  await loadMatrixSong(page);
  await pickEffect(page);
  const settings = settingsOf(page);
  await settings.getByRole('switch', { name: 'React to music' }).click();
  await expect(settings.getByText('Sensitivity', { exact: true })).toBeHidden();
  await settings.getByRole('button', { name: 'Reset all' }).click();
  await expect(settings.getByText('Sensitivity', { exact: true })).toBeVisible();
});

test('shared settings stay when flipping to the next effect, its own do not', async ({ page }) => {
  await loadMatrixSong(page);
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
  await loadMatrixSong(page);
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
  await expect.poll(() => currentFrame(page)).toBeGreaterThan(rows.length - 200);
});

test('typed text and its font show up in the export', async ({ page }) => {
  await loadMatrixSong(page);
  await pickEffect(page, 'text-letters');
  const rows = [await saveAndReadRows(page)];
  await page.getByLabel('Text to show').fill('O');
  await expect(page.getByRole('button', { name: /^Export/ })).toBeDisabled();
  await waitForFrames(page);
  rows.push(await saveAndReadRows(page));

  await page.getByRole('button', { name: 'Ndot', exact: true }).click();
  await expect(page.getByRole('button', { name: /^Export/ })).toBeDisabled();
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
    await loadMatrixSong(page);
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
    await loadMatrixSong(page);
    const scrolled = await page.evaluate(() => window.scrollY);
    await expect(page.locator('[data-effect="text-letters"]')).not.toBeInViewport();
    await page.getByRole('button', { name: 'Text', exact: true }).click();
    await expect(page.locator('[data-effect="text-letters"]')).toBeInViewport();
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
  });

  test('previews move as recorded loops, or follow the song when live', async ({ page }) => {
    await loadMatrixSong(page);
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
    await playButton(page).click();
    await expect.poll(moves).toBe(true);
    await page.reload();
    await loadMatrixSong(page);
    await expect(page.getByRole('switch', { name: 'Live previews' })).toBeChecked();
  });
});

test('album art comes from the song, or from a chosen picture', async ({ page }) => {
  await loadMatrixSong(page, 'e2e/assets/cover.mp3');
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

  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose a picture' }).click();
  await (await chooser).setFiles('e2e/assets/cover-right.png');
  await waitForFrames(page);
  const chosen = halves(await saveAndReadRows(page));
  expect(chosen.right).toBeGreaterThan(10 * chosen.left);
});

test('the file is named as typed, also when saving with the keyboard', async ({ page }) => {
  await loadMatrixSong(page);
  await page.getByLabel('File name').fill('my tone');
  await expect(page.getByLabel('File name')).toHaveValue('my_tone');
  const download = page.waitForEvent('download');
  await page.keyboard.press('Control+s');
  expect((await download).suggestedFilename()).toMatch(/^my_tone.*\.ogg$/);
  await expect(page.getByRole('dialog', { name: 'Your ringtone is ready' })).toBeVisible();
});

test.describe('playback', () => {
  const seekToMiddle = (page: Page) =>
    page.getByRole('slider', { name: 'Position in the song' }).click();

  test('Space plays, and seeking does not stop it', async ({ page }) => {
    await loadMatrixSong(page);
    await page.keyboard.press('Space');
    await expect.poll(() => currentFrame(page)).toBeGreaterThan(5);
    await seekToMiddle(page);
    await expect.poll(() => currentFrame(page)).toBeGreaterThan(160);
  });

  test('changing the effect keeps the position', async ({ page }) => {
    await loadMatrixSong(page);
    await seekToMiddle(page);
    await expect.poll(() => currentFrame(page)).toBeGreaterThan(140);
    await pickEffect(page);
    expect(await currentFrame(page)).toBeGreaterThan(140);
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Home');
    await expect.poll(() => currentFrame(page)).toBe(1);
  });

  test('typing in the file name does not trigger shortcuts', async ({ page }) => {
    await loadMatrixSong(page);
    const filename = page.getByLabel('File name');
    await filename.fill('ab');
    await filename.press('ArrowLeft');
    await filename.press('Space');
    await expect(filename).toHaveValue('a_b');
    expect(await currentFrame(page)).toBe(1);
  });
});

test('the saved file holds graded brightness for every frame', async ({ page }) => {
  await loadMatrixSong(page);
  await pickEffect(page, 'spinny');
  const rows = await saveAndReadRows(page);
  expect(rows.length).toBeGreaterThan(290);
  expect(rows.every((row) => row.length === 625)).toBe(true);
  expect(rows.every((row) => row[0] === 0 && row[624] === 0)).toBe(true);
  const levels = new Set(rows.flat());
  expect(Math.max(...levels)).toBeLessThanOrEqual(4095);
  expect(levels.size).toBeGreaterThan(50);
});

test('an unreadable file reports an error and can be retried', async ({ page }) => {
  await openMatrix(page);
  await pickSong(page, { name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('text') });
  await expect(page.getByText('This is not a song or a video')).toBeVisible();
  await pickSong(page, {
    name: 'broken.mp3',
    mimeType: 'audio/mpeg',
    buffer: Buffer.from('not audio')
  });
  await expect(page.locator('[data-sonner-toast][data-type=error]').first()).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
  await pickSong(page, audioFixture);
  await page.getByRole('dialog').getByRole('button', { name: 'Continue' }).click();
  await waitForFrames(page);
});

for (const { name, path, size } of PHONES) {
  test(`${name}: a video is cropped, shown and exported`, async ({ page }) => {
    await openMatrix(page, path);
    await pickSong(page, videoFixture);
    // 96x64, so the largest circle covers x = 16..80 and the white half ends in the middle.
    await expect(page.getByRole('dialog').getByTestId('crop-circle')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Continue' }).click();
    await waitForFrames(page);
    await expect(page.getByRole('button', { name: 'The video itself' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    const rows = await saveAndReadRows(page);
    expect(rows).toHaveLength(60);
    const center = (size - 1) / 2;
    const middle = rows[30].slice(center * size, (center + 1) * size);
    expect(Math.min(...middle.slice(0, center - 1))).toBeGreaterThan(3500);
    expect(Math.max(...middle.slice(center + 2))).toBe(0);
  });
}

test('a finished ringtone brings its light along', async ({ page }) => {
  await loadMatrixSong(page);
  await pickEffect(page, 'spinny');
  const tone = await exportTone(page);
  const rows = readGlyphRows(await readFile(tone.path));
  await pickSong(page, {
    name: tone.name,
    mimeType: 'audio/ogg',
    buffer: await readFile(tone.path)
  });
  await page.getByRole('dialog').getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('button', { name: 'The light in the file' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await waitForFrames(page);
  const again = await saveAndReadRows(page);
  // Levels are rounded to 256 steps, and the very dim ones are switched off.
  rows[60].forEach((level, i) => {
    if (level > 200) expect(Math.abs(again[60][i] - level)).toBeLessThan(20);
  });
  expect(again[60].some((level) => level > 1000)).toBe(true);
});

test('the picture settings change the export and can be undone', async ({ page }) => {
  await loadMatrixSong(page);
  const countLit = async () => (await saveAndReadRows(page))[0].filter((level) => level > 0).length;
  const lit = await countLit();
  await openTab(page, 'Settings');
  const swap = page.getByRole('switch', { name: 'Swap light and dark' });
  await swap.click();
  expect(await countLit()).toBeGreaterThan(1.5 * lit);
  await page.keyboard.press('Control+z');
  await expect(swap).not.toBeChecked();
  expect(await countLit()).toBe(lit);
});
