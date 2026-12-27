import { readFile } from 'fs/promises';
import { expect, openMoreMenu, test } from './fixtures';
import {
  drawLine,
  loadMatrixSong,
  openDrawing,
  openMatrix,
  PHONES,
  playButton,
  saveAndReadRows,
  surfaceOf
} from './matrix';

const drawn = '[data-cell][aria-label$=", drawn"]';

for (const { name, path, size } of PHONES) {
  test(`${name}: drawings are exported on the frames where they were made`, async ({ page }) => {
    await loadMatrixSong(page, undefined, path);
    await page.getByRole('button', { name: 'No effect' }).click();
    await openDrawing(page);
    const middle = (size - 1) / 2;
    // Without waiting in between: a stroke must never land on the frame before.
    await drawLine(page, size, [2, middle], [5, middle]);
    await page.keyboard.press('ArrowRight');
    await drawLine(page, size, [middle, 2], [middle, 4]);
    await expect(page.locator(drawn)).toHaveCount(2);

    const rows = await saveAndReadRows(page);
    const lit = (frame: number) =>
      rows[frame].flatMap((level, i) => (level === 4095 ? [i] : level > 0 ? [-1] : []));
    const across = [2, 3, 4, 5].map((col) => middle * size + col);
    const down = [2, 3, 4].map((row) => row * size + middle);
    // At 10 fps every drawing lasts six frames.
    for (const frame of [0, 5]) expect(lit(frame)).toEqual(across);
    for (const frame of [6, 11]) expect(lit(frame)).toEqual(down);
    expect(lit(12)).toEqual([]);
  });
}

test.beforeEach(({ page }) => page.setViewportSize({ width: 1440, height: 900 }));

test('strokes are undone one by one, and the right button erases', async ({ page }) => {
  await loadMatrixSong(page);
  await openDrawing(page);
  await drawLine(page, 25, [5, 5], [15, 5]);
  await expect(page.locator(drawn)).toHaveCount(1);
  await drawLine(page, 25, [5, 5], [15, 5], 'right');
  await expect(page.locator(drawn)).toHaveCount(0);
  await page.keyboard.press('Control+z');
  await expect(page.locator(drawn)).toHaveCount(1);
  await page.keyboard.press('Control+z');
  await expect(page.locator(drawn)).toHaveCount(0);
  await page.keyboard.press('Control+Shift+z');
  await expect(page.locator(drawn)).toHaveCount(1);
});

test('frames are repeated, copied, pasted and deleted, also several at once', async ({ page }) => {
  await loadMatrixSong(page);
  await openDrawing(page);
  await drawLine(page, 25, [5, 5], [15, 5]);
  await page.keyboard.press('Control+d');
  await expect(page.locator(drawn)).toHaveCount(2);
  await page.locator('[data-cell="0"]').click();
  await page.locator('[data-cell="1"]').click({ modifiers: ['Shift'] });
  await expect(page.locator('[data-cell][aria-pressed=true]')).toHaveCount(2);
  await page.keyboard.press('Control+c');
  await page.locator('[data-cell="4"]').click();
  await page.keyboard.press('Control+v');
  await expect(page.locator(drawn)).toHaveCount(4);
  await page.keyboard.press('Delete');
  await expect(page.locator(drawn)).toHaveCount(3);
  await expect(page.locator('[data-cell="5"]')).toHaveAccessibleName(/drawn/);
});

test('changing the phone asks before it removes drawings', async ({ page }) => {
  await loadMatrixSong(page);
  await openDrawing(page);
  await drawLine(page, 25, [5, 5], [15, 5]);
  await page.getByRole('radio', { name: 'Phone (4a) Pro' }).click();
  const dialog = page.getByRole('dialog', { name: 'Switch to Phone (4a) Pro?' });
  await dialog.getByRole('button', { name: 'Keep editing' }).click();
  await expect(page).toHaveURL(/np3$/);
  await expect(page.locator(drawn)).toHaveCount(1);
  await page.getByRole('radio', { name: 'Phone (4a) Pro' }).click();
  await dialog.getByRole('button', { name: 'Remove and switch' }).click();
  await expect(page).toHaveURL(/np4a-pro$/);
  await expect(surfaceOf(page)).toBeVisible();
  await expect(page.locator(drawn)).toHaveCount(0);
});

test('a project can be saved and opened again', async ({ page }) => {
  await loadMatrixSong(page);
  await openDrawing(page);
  await drawLine(page, 25, [5, 5], [15, 5]);
  const download = page.waitForEvent('download');
  await openMoreMenu(page, /Export Project/);
  const project = await readFile(await (await download).path());
  await page.keyboard.press('Delete');
  await expect(page.locator(drawn)).toHaveCount(0);

  const chooser = page.waitForEvent('filechooser');
  await openMoreMenu(page, /Import Project/);
  await (
    await chooser
  ).setFiles({
    name: 'project.json',
    mimeType: 'application/json',
    buffer: project
  });
  await expect(page.locator(drawn)).toHaveCount(1);
});

test('drawing works in the floating window too', async ({ page }) => {
  await loadMatrixSong(page);
  await openDrawing(page);
  await page.getByRole('button', { name: 'Float', exact: true }).click();
  await drawLine(page, 25, [8, 12], [16, 12]);
  await expect(page.locator(drawn)).toHaveCount(1);
});

test('the tour shows itself once', async ({ page }) => {
  await openMatrix(page);
  await expect(page.getByText('A tiny screen? For me?')).toBeHidden();
  await page.getByRole('tab', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Show me around again' }).click();
  await expect(page.getByText('A tiny screen? For me?')).toBeVisible();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await expect(page.getByText('Now draw on it')).toBeVisible();
  await expect(surfaceOf(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('region', { name: 'Light effects' })).toBeVisible();
});

test('nothing of the demo song is left after the tour', async ({ page }) => {
  await openMatrix(page);
  const empty = async () => {
    await expect(playButton(page)).toBeDisabled();
    await expect(page.locator('[data-tour="tools"]')).toContainText('0.00 / 0.00');
    await page.keyboard.press('Space');
    await openDrawing(page);
    await expect(page.getByRole('button', { name: 'Choose a song' })).toBeVisible();
    await expect(surfaceOf(page)).toBeHidden();
    await page.getByRole('radio', { name: 'Effects' }).click();
  };
  await empty();
  await page.getByRole('tab', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Show me around again' }).click();
  await expect(page.locator('[data-tour="tools"]')).toContainText('/ 8.00');
  await page.keyboard.press('Escape');
  await empty();
  // The effects can still be tried.
  const picture = () =>
    page
      .locator('[data-tour="matrix"] canvas')
      .first()
      .evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
  const before = await picture();
  await expect.poll(picture).not.toBe(before);
});

test('shapes are mirrored to all quarters, and can be moved', async ({ page }) => {
  await loadMatrixSong(page);
  await page.getByRole('button', { name: 'No effect' }).click();
  await openDrawing(page);
  await page.getByRole('button', { name: 'Line', exact: true }).click();
  await expect(page.getByText('Drag from one end to the other.')).toBeVisible();
  await page.keyboard.press('m');
  await page.keyboard.press('Shift+M');
  await expect(page.getByTestId('mirror-line')).toHaveCount(2);
  await drawLine(page, 25, [6, 8], [9, 8]);
  await page.keyboard.press('v');
  await drawLine(page, 25, [12, 12], [13, 12]);

  const row = (await saveAndReadRows(page))[0];
  const lit = row.flatMap((level, i) => (level > 0 ? [[i % 25, Math.floor(i / 25)]] : []));
  const columns = [7, 8, 9, 10, 16, 17, 18, 19];
  expect(lit).toEqual([8, 16].flatMap((y) => columns.map((x) => [x, y])));
  // Every drag was one step.
  await page.keyboard.press('Control+z');
  await expect(page.locator(drawn)).toHaveCount(1);
  await page.keyboard.press('Control+z');
  await expect(page.locator(drawn)).toHaveCount(0);
});

test('the previous drawing shows in red, and only if wanted', async ({ page }) => {
  await loadMatrixSong(page);
  await openDrawing(page);
  await drawLine(page, 25, [5, 5], [15, 5]);
  const redPixels = () =>
    surfaceOf(page)
      .locator('canvas')
      .first()
      .evaluate((canvas) => {
        const { data } = (canvas as HTMLCanvasElement).getContext('2d')!.getImageData(0, 0, 25, 25);
        return data.filter((value, i) => i % 4 === 3 && value > 0 && data[i - 3] > 200).length;
      });
  expect(await redPixels()).toBe(0);
  await page.keyboard.press('ArrowRight');
  await expect.poll(redPixels).toBe(11);
  await page.getByRole('button', { name: 'Previous drawing' }).click();
  await expect.poll(redPixels).toBe(0);
});

test('pasting right after going to another frame lands there', async ({ page }) => {
  await loadMatrixSong(page);
  await openDrawing(page);
  await drawLine(page, 25, [5, 5], [15, 5]);
  await page.keyboard.press('Control+c');
  // Both in one task, so that nothing is drawn in between.
  await page.evaluate(() => {
    document.querySelector<HTMLElement>('[data-cell="4"]')!.click();
    const init = { key: 'v', code: 'KeyV', ctrlKey: true, bubbles: true };
    document.body.dispatchEvent(new KeyboardEvent('keydown', init));
  });
  await expect(page.locator('[data-cell="4"]')).toHaveAccessibleName(/drawn/);
});
