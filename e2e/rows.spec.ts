import type { Page } from '@playwright/test';
import {
  blocks,
  chooseDevice,
  expect,
  inZone,
  loadAudio,
  openEditor,
  rows,
  test
} from './fixtures';

const box = async (page: Page, selector: string) =>
  (await page.locator(selector).first().boundingBox())!;
const collapse = (page: Page) =>
  page.getByRole('button', { name: 'Show light 4 as one row' }).click();
const expand = (page: Page) =>
  page.getByRole('button', { name: 'Show the segments of light 4' }).click();
/** The fourth row is light 4 while it is collapsed. */
const addToMainRow = (page: Page) =>
  page.locator('[data-row="3"]').dblclick({ position: { x: 200, y: 20 } });

test.beforeEach(async ({ page }) => {
  await openEditor(page);
  await chooseDevice(page, 'Phone (2)');
  await expect(page.locator('[data-sonner-toast]')).toContainText('Too many rows?');
  await loadAudio(page);
});

test('the arrow is beside the first segment, and stays in view', async ({ page }) => {
  const arrow = page.getByRole('button', { name: 'Show light 4 as one row' }).locator('svg');
  const first = (await page
    .getByRole('button', { name: 'Select row 4.1', exact: true })
    .boundingBox())!;
  const { y } = (await arrow.boundingBox())!;
  expect(y).toBeGreaterThan(first.y);
  expect(y).toBeLessThan(first.y + first.height);
  await page.locator('main .overflow-auto').evaluate((element) => element.scrollBy(0, 300));
  await expect(arrow).toBeInViewport();

  // Collapsing from here brings the main row back into view, below the waveform.
  const at = (await arrow.boundingBox())!;
  await page.mouse.click(at.x + 5, at.y + 5);
  await expect(rows(page)).toHaveCount(18);
  const timeline = (await page.locator('main .overflow-auto').boundingBox())!;
  const main = (await page.getByRole('button', { name: 'Select row 4' }).boundingBox())!;
  expect(main.y).toBeGreaterThanOrEqual(timeline.y + 75);
});

test('a block on the main row is on every segment, and moves as one', async ({ page }) => {
  await collapse(page);
  await expect(rows(page)).toHaveCount(18);
  await addToMainRow(page);
  await expect(blocks(page)).toHaveCount(1);
  await expect(blocks(page)).toHaveAttribute('title', /same block on all 16 segments/);
  await expect(page.getByText('33 zones · 16 blocks')).toBeVisible();

  const before = await box(page, '[data-drag-handler]');
  await page.mouse.move(before.x + 20, before.y + 15);
  await page.mouse.down();
  await page.mouse.move(before.x + 140, before.y + 15, { steps: 10 });
  await page.mouse.up();
  await expect(blocks(page)).toHaveCount(1);
  expect((await box(page, '[data-drag-handler]')).x).toBeGreaterThan(before.x + 80);

  await expand(page);
  await expect(rows(page)).toHaveCount(33);
  await expect(blocks(page)).toHaveCount(16);
});

test('segments that differ are dashed, and a double-click shows them', async ({ page }) => {
  await collapse(page);
  await addToMainRow(page);
  await expand(page);
  await inZone(page, 5).click();
  await page.keyboard.press('Delete');
  await expect(blocks(page)).toHaveCount(15);

  await collapse(page);
  await expect(blocks(page)).toHaveAttribute('data-whole', 'false');
  await expect(blocks(page)).toHaveAttribute('title', /15 of 16 segments/);
  await expect(page.locator('[data-trim-handler]')).toHaveCount(0);
  await blocks(page).dblclick();
  await expect(rows(page)).toHaveCount(33);
  await expect(blocks(page)).toHaveCount(15);
});

test('all lights can be collapsed at once, and menus know the main row', async ({ page }) => {
  await page.getByRole('button', { name: 'Show every light as one row' }).click();
  await expect(rows(page)).toHaveCount(11);
  await page.locator('[data-row="3"]').click({ button: 'right', position: { x: 200, y: 15 } });
  await page.getByRole('menuitem', { name: 'Add to all segments here' }).click();
  await expect(blocks(page)).toHaveCount(1);
  await blocks(page).click({ button: 'right' });
  await page.getByRole('menuitemradio', { name: 'Strobe', exact: true }).click();
  await expect(blocks(page)).toHaveAttribute('title', /Effect: Strobe/);
  await page.getByRole('button', { name: 'Show all segments' }).click();
  await expect(page.locator('[title*="Effect: Strobe"]')).toHaveCount(16);
});
