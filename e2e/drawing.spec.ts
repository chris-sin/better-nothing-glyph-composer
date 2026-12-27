import { readFile } from 'fs/promises';
import { expect, openMoreMenu, test } from './fixtures';
import {
  drawLine,
  loadMatrixSong,
  openDrawing,
  openMatrix,
  PHONES,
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
  await openMatrix(page);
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
  await openMatrix(page);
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
  await openMatrix(page);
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
  await openMatrix(page);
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
