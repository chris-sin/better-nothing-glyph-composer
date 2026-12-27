import type { Locator, Page } from '@playwright/test';
import {
  addBlock,
  blocks,
  expect,
  inZone,
  loadAudio,
  movePlayhead,
  openEditor,
  openTab,
  test
} from './fixtures';

const box = async (locator: Locator) => (await locator.boundingBox())!;
const selected = (page: Page) => page.locator('[data-selected-block="true"]');
const position = (page: Page) =>
  page.locator('#playing_indicator').evaluate((element) => parseFloat(element.style.marginLeft));

async function dragTo(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 10 });
}

test.beforeEach(async ({ page }) => {
  await openEditor(page);
  await loadAudio(page);
  // The beeps have a tempo of their own, which would get in the way of exact positions.
  const beats = page.getByRole('button', { name: 'Show the beat' });
  await expect(beats).toBeEnabled();
  if ((await beats.getAttribute('aria-pressed')) === 'true') await beats.click();
});

test('a block can be dragged to another row, and undo names the change', async ({ page }) => {
  await addBlock(page, 0, 200);
  const start = await box(blocks(page).first());
  await dragTo(page, { x: start.x + 20, y: start.y + 15 }, { x: start.x + 22, y: start.y + 87 });
  await page.mouse.up();
  await expect(inZone(page, 2)).toHaveCount(1);
  const undo = page.getByRole('button', { name: 'Undo' });
  await expect(undo).toHaveAttribute('title', /Undo: Move block/);
  await undo.click();
  await expect(inZone(page, 0)).toHaveCount(1);
  await expect(page.getByRole('button', { name: 'Redo' })).toHaveAttribute('title', /Move block/);
});

test('a dragged block snaps to its neighbours', async ({ page }) => {
  await addBlock(page, 0, 100);
  await addBlock(page, 1, 400);
  const [left, right] = [await box(inZone(page, 0)), await box(inZone(page, 1))];
  // Almost up to the end of the left block.
  const distance = left.x + left.width - right.x + 5;
  const grab = { x: right.x + 20, y: right.y + 15 };
  await dragTo(page, grab, { x: grab.x + distance, y: grab.y });
  await expect(page.locator('[data-snap-line]')).toBeVisible();
  await page.mouse.up();
  await expect(page.locator('[data-snap-line]')).toHaveCount(0);
  const moved = await box(selected(page));
  expect(Math.abs(moved.x - left.x - left.width)).toBeLessThan(1);
});

test('the start of a block can be dragged too', async ({ page }) => {
  await addBlock(page, 0, 200);
  const before = await box(blocks(page).first());
  const grab = { x: before.x + 1, y: before.y + 15 };
  await dragTo(page, grab, { x: grab.x - 60, y: grab.y });
  await page.mouse.up();
  const after = await box(blocks(page).first());
  expect(after.width).toBeGreaterThan(before.width + 40);
  expect(after.x + after.width).toBeCloseTo(before.x + before.width, 0);
});

test('only the waveform moves the playhead', async ({ page }) => {
  await movePlayhead(page, 250);
  await expect.poll(() => position(page)).toBeCloseTo(250, 0);

  await addBlock(page, 0, 100);
  await expect(selected(page)).toHaveCount(1);
  await page.locator('[data-row="3"]').click({ position: { x: 350, y: 15 } });
  await expect(selected(page)).toHaveCount(0);
  expect(await position(page)).toBeCloseTo(250, 0);
});

test('adding a block while the song plays does not skip', async ({ page }) => {
  await page.getByLabel('Toggle play or pause button').click();
  await expect.poll(() => position(page)).toBeGreaterThan(20);
  await addBlock(page, 1, 600);
  // Playback goes on from where it was: nowhere near the new block yet.
  const after = await position(page);
  expect(after).toBeLessThan(500);
  await expect.poll(() => position(page)).toBeGreaterThan(after);
  await expect(inZone(page, 1)).toHaveCount(1);
});

test('the page turns during playback, but not while someone works in the rows', async ({
  page
}) => {
  const timeline = page.locator('main .overflow-auto');
  const scrolled = () => timeline.evaluate((element) => element.scrollLeft);
  for (let i = 0; i < 3; i++) await page.getByTitle('Zoom in timeline').click();
  const { x, y, width } = await box(timeline);
  const play = page.getByLabel('Toggle play or pause button');

  // Holds the mouse on a row until the playhead is out of view.
  await play.click();
  await page.mouse.move(x + 200, y + 150);
  await page.mouse.down();
  await expect.poll(() => position(page)).toBeGreaterThan(width);
  expect(await scrolled()).toBe(0);
  await page.mouse.up();
  await play.click();

  await movePlayhead(page, 100);
  await page.waitForTimeout(3000); // The timeline is left alone again after this long.
  await play.click();
  await expect.poll(scrolled, { timeout: 10_000 }).toBeGreaterThan(300);
});

test('keyboard: duplicate, nudge, split, select none and zoom', async ({ page }) => {
  await addBlock(page, 0, 100);
  await page.keyboard.press('ControlOrMeta+d');
  await expect(blocks(page)).toHaveCount(2);
  await expect(selected(page)).toHaveCount(1);

  const before = await box(selected(page));
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('ArrowDown');
  await expect(inZone(page, 1)).toHaveCount(1);
  expect((await box(selected(page))).x).toBeCloseTo(before.x + 16, 0);

  await movePlayhead(page, 220);
  await inZone(page, 1).click();
  await page.keyboard.press('s');
  await expect(inZone(page, 1)).toHaveCount(2);

  await page.keyboard.press('Escape');
  await expect(selected(page)).toHaveCount(0);
  const { width } = await box(inZone(page, 0));
  await page.keyboard.press('Equal');
  await expect.poll(async () => (await box(inZone(page, 0))).width).toBeCloseTo(width * 1.5, 0);
});

test('number keys add blocks that last as long as the key is held', async ({ page }) => {
  await page.keyboard.press('2');
  await expect(inZone(page, 1)).toHaveCount(1);
  await page.keyboard.press('Space');
  await expect.poll(() => position(page)).toBeGreaterThan(120);
  await page.keyboard.down('4');
  await page.waitForTimeout(700);
  await page.keyboard.up('4');
  await page.keyboard.press('Space');
  await expect(inZone(page, 3)).toHaveCount(1);
  const { width } = await box(inZone(page, 3));
  expect(width).toBeGreaterThan(95);
  expect(width).toBeLessThan(170);
});

test('row numbers select rows, and the panel changes what is selected', async ({ page }) => {
  await addBlock(page, 0, 100);
  await addBlock(page, 0, 300);
  await addBlock(page, 1, 100);
  await page.getByRole('button', { name: 'Select row 1' }).click();
  await expect(selected(page)).toHaveCount(2);

  const panel = page.getByRole('region', { name: 'Selected blocks' });
  await expect(panel.getByLabel('Start (ms)')).toHaveValue('');
  await panel.getByLabel('Duration (ms)').fill('250');
  await page.keyboard.press('Enter');
  await expect(page.locator('[title*="Duration: 0.25 s"]')).toHaveCount(2);
  await panel.getByRole('combobox').click();
  await page.getByRole('option', { name: 'Fade Out' }).click();
  await expect(page.locator('[title*="Effect: Fade Out"]')).toHaveCount(2);
});

test('empty space has a menu to add and paste there', async ({ page }) => {
  const at = (x: number) => ({ button: 'right', position: { x, y: 15 } }) as const;
  await page.locator('[data-row="2"]').click(at(200));
  await page.getByRole('menuitem', { name: 'Add a block here' }).click();
  await expect(inZone(page, 2)).toHaveCount(1);
  await expect(page.getByRole('menu')).toHaveCount(0);
  await page.keyboard.press('ControlOrMeta+c');
  await page.locator('[data-row="2"]').click(at(400));
  await page.getByRole('menuitem', { name: 'Paste here' }).click();
  await expect(inZone(page, 2)).toHaveCount(2);
});

test('zooming with the wheel keeps what is under the mouse in place', async ({ page }) => {
  await addBlock(page, 0, 300);
  const before = await box(blocks(page).first());
  await page.mouse.move(before.x, before.y + 15);
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -200);
  await page.keyboard.up('Control');
  await expect
    .poll(async () => (await box(blocks(page).first())).width)
    .toBeGreaterThan(before.width * 1.5);
  expect(Math.abs((await box(blocks(page).first())).x - before.x)).toBeLessThan(3);

  await page.getByTitle('Fit the whole song').click();
  const timeline = await box(page.locator('[data-row="0"]'));
  await expect
    .poll(async () => (await box(page.locator('[data-row="0"]'))).width)
    .toBeLessThan(1100);
  expect(timeline.x).toBeGreaterThanOrEqual(0);
});

test('the beat of the song can be shown', async ({ page }) => {
  await expect(page.locator('[data-beat-lines]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show the beat' }).click();
  await expect(page.locator('[data-beat-lines]')).toHaveCount(1);
  await openTab(page, 'Settings');
  await expect(page.getByLabel('Show the beat').last()).toBeChecked();
});

test('the speed button slows playback down, then returns to normal', async ({ page }) => {
  const speed = page.getByRole('button', { name: /Playback speed/ });
  for (const next of ['0.75×', '0.5×', '1×']) {
    await speed.click();
    await expect(speed).toHaveText(next);
  }
});
