/**
 * Takes pictures of both editors to compare designs: `bun e2e/scripts/take-screenshots.ts v2`.
 * They go to `e2e/screenshots/<name>/`. Needs a running server; set `URL` if it is not on 4173.
 */
import { chromium, type Page } from '@playwright/test';

const [name = 'latest'] = process.argv.slice(2);
const base = process.env.URL ?? 'http://localhost:4173';
const folder = `e2e/screenshots/${name}`;
const SIZES = { desktop: [1440, 900], laptop: [1280, 720], tablet: [820, 1180], phone: [390, 844] };
const PHONES = {
  '1': 'Phone (1)',
  '2': 'Phone (2)',
  '2a': 'Phone (2a)',
  '3a': 'Phone (3a)',
  '4a': 'Phone (4a)',
  '4b': 'Phone (4b)'
};

const browser = await chromium.launch();

async function openPage([width, height]: number[], hasSeenTour = true): Promise<Page> {
  const page = await browser.newPage({ viewport: { width, height } });
  if (hasSeenTour) {
    await page.addInitScript(() => {
      localStorage.setItem('hasSeenTour', 'true');
      localStorage.setItem('hasSeenMatrixTour', 'true');
    });
  }
  await page.goto(base);
  await page.getByText(hasSeenTour ? 'Choose a song' : 'Show me around').waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}

/** Opens a song, makes a light show for it and stops in the middle of a beat. */
async function makeShow(page: Page) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose a song' }).click();
  await (await chooser).setFiles('e2e/assets/house.mp3');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('tab', { name: 'Auto' }).click();
  await page.getByRole('button', { name: 'Smooth', exact: true }).click();
  await page.getByRole('button', { name: 'Make the light show' }).click();
  await page.locator('[data-drag-handler]').first().waitFor();
  const play = page.getByLabel('Toggle play or pause button');
  await play.click();
  await page.waitForTimeout(3000);
  await play.click();
  await page.getByRole('tab', { name: 'Create' }).click();
  await page.mouse.move(0, 0);
  await page.waitForTimeout(800);
}

async function save(page: Page, file: string, fullPage = false) {
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: `${folder}/${file}.png`, fullPage });
}

/** The editor of the phones with a matrix: its effects, a drawing on top and its tour. */
async function showMatrix(path: string, size: keyof typeof SIZES) {
  const file = `${path.slice(1)}-${size}`;
  const page = await openPage(SIZES[size]);
  await page.goto(base + path);
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: /Drop a song/ }).click();
  await (await chooser).setFiles('e2e/assets/house.mp3');
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.waitForTimeout(6000);
  await save(page, file);
  await page.getByRole('radio', { name: 'Draw frames' }).click();
  const { x, y, width } = (await page.getByTestId('drawing-surface').boundingBox())!;
  await page.mouse.move(x + width * 0.3, y + width * 0.3);
  await page.mouse.down();
  await page.mouse.move(x + width * 0.7, y + width * 0.7, { steps: 5 });
  await page.mouse.up();
  await page.waitForTimeout(500);
  await save(page, `${file}-drawing`);
  await page.close();
}

async function showMatrixTour() {
  const page = await openPage(SIZES.desktop);
  await page.goto(`${base}/np3`);
  await page.getByRole('tab', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Show me around again' }).click();
  for (let step = 1; step <= 8; step++) {
    await page.waitForTimeout(500);
    await save(page, `np3-tour-${step}`);
    await page.keyboard.press('ArrowRight');
  }
  await page.close();
}

await Promise.all([
  ...['/np3', '/np4a-pro'].flatMap((path) => [
    showMatrix(path, 'desktop'),
    showMatrix(path, 'phone')
  ]),
  showMatrixTour(),
  ...Object.entries(SIZES).map(async ([size, dimensions]) => {
    const page = await openPage(dimensions);
    const isTall = dimensions[0] < 1024;
    await save(page, `home-${size}`, isTall);
    await makeShow(page);
    await save(page, `editor-${size}`, isTall);
  }),
  ...(['laptop', 'phone'] as const).map(async (size) => {
    const page = await openPage(SIZES[size], false);
    for (let step = 0; step < 11; step++) {
      await page.waitForTimeout(900); // The ring moves to its place.
      await page.screenshot({ path: `${folder}/tour-${size}-${step}.png` });
      await page.keyboard.press('Enter');
    }
  }),
  ...(['laptop', 'phone'] as const).map(async (size) => {
    const page = await openPage(SIZES[size]);
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Choose a song' }).click();
    await (await chooser).setFiles('e2e/assets/house.mp3');
    await page.getByRole('slider', { name: 'Start' }).focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press('PageUp');
    await page.getByRole('slider', { name: 'End' }).focus();
    for (let i = 0; i < 2; i++) await page.keyboard.press('PageDown');
    await page.getByRole('button', { name: 'Loop' }).click();
    await page.getByTestId('trim-part').click();
    await page.waitForTimeout(300);
    await save(page, `trim-${size}`);
  }),
  ...Object.entries(PHONES).map(async ([id, label]) => {
    const page = await openPage(SIZES.desktop);
    await page.getByRole('radio', { name: label, exact: true }).click();
    await makeShow(page);
    await save(page, `phone-${id}`);
  }),
  (async () => {
    const page = await openPage(SIZES.laptop);
    await page.getByRole('radio', { name: 'Phone (2)', exact: true }).click();
    await page.getByRole('button', { name: 'Float' }).click();
    await makeShow(page);
    await page.getByRole('button', { name: 'Hide the side panel' }).click();
    await page.waitForTimeout(500); // The waveform is drawn a little later.
    await save(page, 'floating-phone');
    // The ring as one row, with a block on all its segments and one place where they differ.
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');
    for (const [row, x] of [
      [5, 500],
      [7, 530],
      [9, 560]
    ]) {
      await page.locator(`[data-row="${row}"]`).dblclick({ position: { x, y: 15 } });
    }
    await page.getByRole('button', { name: 'Show light 4 as one row' }).click();
    await page.locator('[data-row="3"]').dblclick({ position: { x: 200, y: 15 } });
    await page.mouse.move(0, 0);
    await page.waitForTimeout(300);
    await save(page, 'collapsed-light');
  })(),
  (async () => {
    const page = await openPage(SIZES.desktop);
    await page.getByRole('radio', { name: '15 zones' }).click();
    await page.getByRole('button', { name: 'Zone labels' }).click();
    await makeShow(page);
    await save(page, 'phone-1-15-zones');
    // The timeline up close, with a selection and its menu.
    for (let i = 0; i < 4; i++) await page.getByTitle('Zoom in timeline').click();
    await page.getByRole('button', { name: 'Select row 3.3' }).click();
    await page.waitForTimeout(500); // The waveform is drawn a little later.
    await save(page, 'timeline-selection');
    await page.locator('[data-selected-block="true"]').first().click({ button: 'right' });
    await page.waitForTimeout(400); // The menu fades in.
    await save(page, 'timeline-menu');
    await page.keyboard.press('Escape');
    for (const tab of ['Auto', 'Settings', 'Help']) {
      await page.getByRole('tab', { name: tab }).click();
      await page.waitForTimeout(300); // The underline fades in.
      await save(page, `tab-${tab.toLowerCase()}`);
    }
  })()
]);
await browser.close();
