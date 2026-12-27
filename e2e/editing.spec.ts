import type { Locator, Page } from '@playwright/test';
import {
  addBlock,
  blocks,
  expect,
  inZone,
  loadAudio,
  openEditor,
  openMoreMenu,
  openTab,
  test
} from './fixtures';

const selection = (page: Page) => page.getByRole('region', { name: 'Selected blocks' });
const left = async (block: Locator) => (await block.boundingBox())!.x;
const undo = (page: Page) => page.getByRole('button', { name: 'Undo' });
const position = (page: Page) =>
  page.locator('#playing_indicator').evaluate((element) => parseFloat(element.style.marginLeft));

async function drag(page: Page, block: Locator, distance: number) {
  const box = (await block.boundingBox())!;
  await page.mouse.move(box.x + 20, box.y + 15);
  await page.keyboard.down('Alt'); // Without snapping, so that the distance is exact.
  await page.mouse.down();
  await page.mouse.move(box.x + 20 + distance, box.y + 15, { steps: 20 });
  await page.mouse.up();
  await page.keyboard.up('Alt');
}

test.beforeEach(async ({ page }) => {
  await openEditor(page);
  await loadAudio(page);
});

test('a drag follows the pointer, keeps the selection and is one undo step', async ({ page }) => {
  await addBlock(page, 0, 100);
  const block = blocks(page).first();
  const start = await left(block);
  await drag(page, block, 200);
  expect(Math.abs((await left(block)) - start - 200)).toBeLessThan(5);
  await expect(block).toHaveAttribute('data-selected-block', 'true');

  await undo(page).click();
  expect(await left(block)).toBeCloseTo(start, 0);
  await page.keyboard.press('ControlOrMeta+Shift+z');
  expect(Math.abs((await left(block)) - start - 200)).toBeLessThan(5);
});

test('dragging an unselected block moves that block only', async ({ page }) => {
  await addBlock(page, 0, 100);
  await addBlock(page, 1, 100);
  const [first, second] = [inZone(page, 0), inZone(page, 1)];
  const start = await left(second);
  await drag(page, first, 150);
  expect(await left(first)).toBeGreaterThan(start + 100);
  expect(await left(second)).toBe(start);
});

test('shift-click and dragging a box select several blocks', async ({ page }) => {
  await addBlock(page, 0, 100);
  await addBlock(page, 1, 100);
  const selected = page.locator('[data-selected-block="true"]');
  await expect(selected).toHaveCount(1);
  await inZone(page, 0).click({ modifiers: ['Shift'] });
  await expect(selected).toHaveCount(2);
  await inZone(page, 0).click({ button: 'right' });
  await page.getByRole('menuitemradio', { name: 'Strobe', exact: true }).click();
  await expect(page.locator('[title*="Effect: Strobe"]')).toHaveCount(2);

  await page.getByRole('button', { name: /^Select (all|none)$/ }).click();
  await expect(selected).toHaveCount(0);
  const box = (await inZone(page, 0).boundingBox())!;
  await page.mouse.move(box.x + 200, box.y + 10);
  await page.mouse.down();
  await page.mouse.move(box.x + 10, box.y + 50, { steps: 5 });
  await expect(selected).toHaveCount(2);
  await page.mouse.up();
  await expect(selected).toHaveCount(2);
});

test('typing in a field does not trigger shortcuts', async ({ page }) => {
  await addBlock(page, 0, 100);
  const duration = selection(page).getByLabel('Duration (ms)');
  await duration.press('Backspace');
  await duration.press('Delete');
  await expect(blocks(page)).toHaveCount(1);
  await openTab(page, 'Settings');
  await page.getByLabel('Keyboard shortcuts').click();
  await openMoreMenu(page, /Generate Glyphs/);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByLabel('Keyboard shortcuts')).not.toBeChecked();
});

test('zooming keeps the playback position', async ({ page }) => {
  await page.getByLabel('Toggle play or pause button').click();
  await expect.poll(() => position(page)).toBeGreaterThan(100);
  const before = await position(page);
  await page.getByTitle('Zoom in timeline').click();
  await expect.poll(() => position(page)).toBeGreaterThan(before * 1.4);
});

test('the fit button shows the whole song, and then goes back', async ({ page }) => {
  await addBlock(page, 0, 100);
  const width = async () => (await blocks(page).first().boundingBox())!.width;
  const before = await width();
  const fit = page.getByRole('button', { name: 'Fit the whole song' });
  const back = page.getByRole('button', { name: 'Back to the previous zoom' });
  await fit.click();
  await expect.poll(width).not.toBeCloseTo(before, 0);
  await back.click();
  await expect.poll(width).toBeCloseTo(before, 0);

  // After zooming by hand there is nothing to go back to.
  await fit.click();
  await expect(back).toBeVisible();
  await page.getByTitle('Zoom in timeline').click();
  await expect(fit).toBeVisible();
});

test('one button selects everything, and then nothing', async ({ page }) => {
  await addBlock(page, 0, 100);
  await addBlock(page, 1, 100);
  const selected = page.locator('[data-selected-block="true"]');
  await page.getByRole('button', { name: 'Select all' }).click();
  await expect(selected).toHaveCount(2);
  await page.getByRole('button', { name: 'Select none' }).click();
  await expect(selected).toHaveCount(0);
});

test('generated and edited blocks get the brightness that was entered', async ({ page }) => {
  await openMoreMenu(page, /Generate Glyphs \(Advanced\)/);
  await page.getByLabel('Glyph Brightness (%)').last().fill('50');
  await page.getByRole('button', { name: 'Generate', exact: true }).click();
  await expect(blocks(page).first()).toHaveAttribute('title', /Brightness: 50\.\d+%/);
  await page.keyboard.press('ControlOrMeta+a');
  await selection(page).getByLabel('Brightness (%)').fill('25');
  await page.keyboard.press('Enter');
  await expect(page.locator('[title*="Brightness: 25."]')).toHaveCount(await blocks(page).count());
});

const makeShow = (page: Page) => page.getByRole('button', { name: 'Make the light show' }).click();

for (const [style, effect] of [
  ['Rhythm', 'Fade Out'],
  ['Beats', 'Imported light'],
  ['Smooth', 'Imported light'],
  ['Frequency', 'Imported light'],
  ['Pattern', 'Imported light']
]) {
  test(`auto mode works with ${style}`, async ({ page }) => {
    await addBlock(page, 0, 100);
    await page.getByRole('button', { name: 'Open auto mode' }).click();
    await page.getByRole('button', { name: style, exact: true }).click();
    await makeShow(page);
    await expect(page.locator(`[title*="${effect}"]`).first()).toBeVisible({ timeout: 20_000 });
    await undo(page).click();
    await expect(blocks(page)).toHaveCount(1);
  });
}

test('auto mode builds up a show, light by light', async ({ page }) => {
  await openTab(page, 'Auto');
  const light = (name: number) => page.getByRole('button', { name: `Light ${name}`, exact: true });
  await page.getByRole('button', { name: 'Use none' }).click();
  await expect(page.getByRole('button', { name: 'Make the light show' })).toBeDisabled();
  await light(1).click();
  await makeShow(page);
  await expect(inZone(page, 0).first()).toBeVisible();
  const first = await inZone(page, 0).count();
  expect(await blocks(page).count()).toBe(first);

  await light(3).click();
  await light(1).click();
  await page.getByRole('group', { name: 'Effect' }).or(page.getByLabel('Effect')).first().click();
  await page.getByRole('option', { name: 'Strobe', exact: true }).click();
  await makeShow(page);
  await expect(inZone(page, 2).first()).toHaveAttribute('title', /Effect: Strobe/);
  await expect(inZone(page, 0)).toHaveCount(first);

  // Settings stay when looking at another tab, until they are reset.
  await openTab(page, 'Create');
  await openTab(page, 'Auto');
  await expect(page.getByLabel('Effect')).toContainText('Strobe');
  await page.getByRole('button', { name: 'Reset Rhythm' }).click();
  await expect(page.getByLabel('Effect')).toContainText('Fade Out');
});

test('auto mode can fill only a part of the song', async ({ page }) => {
  await openTab(page, 'Auto');
  await page.getByRole('radio', { name: 'Only a part' }).click();
  await page.getByLabel('From (ms)', { exact: true }).fill('2000');
  await page.keyboard.press('Enter');
  await makeShow(page);
  await expect(blocks(page).first()).toBeVisible();
  const titles = await blocks(page).evaluateAll((all) =>
    all.map((block) => block.getAttribute('title')!)
  );
  for (const title of titles) {
    expect(Number(/Start Time: ([\d.]+)/.exec(title)![1])).toBeGreaterThanOrEqual(2);
  }
});
