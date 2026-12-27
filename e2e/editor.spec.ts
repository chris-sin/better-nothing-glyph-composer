import { readFileSync } from 'fs';
import { inflateSync } from 'zlib';
import type { Locator } from '@playwright/test';
import {
  addBlock,
  blocks,
  chooseDevice,
  expect,
  loadAudio,
  openAudioPopup,
  openEditor,
  openMoreMenu,
  rows,
  test
} from './fixtures';

const box = async (locator: Locator) => (await locator.boundingBox())!;

test.describe('landing page', () => {
  test('looks right on desktop', async ({ page }) => {
    await openEditor(page);
    await expect(page).toHaveScreenshot('landing.png');
  });

  test('looks right on a phone-sized screen', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await openEditor(page);
    await expect(page).toHaveScreenshot('landing-mobile.png');
  });

  test('instructions dialog opens and closes', async ({ page }) => {
    await openEditor(page);
    const open = page.getByRole('button', { name: 'Read Instructions' });
    await open.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Instructions' })).toBeVisible();
    await expect(page).toHaveScreenshot('instructions-dialog.png');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await open.click();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();
  });
});

test.describe('interaction styles', () => {
  test('buttons show a pointer and change on hover', async ({ page }) => {
    await openEditor(page);
    const load = page.getByRole('button', { name: 'Load Audio' });
    await expect(load).toHaveCSS('cursor', 'pointer');
    await expect(load).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await load.hover();
    await expect(load).toHaveCSS('background-color', 'rgb(0, 0, 0)');
    await expect(load).toHaveCSS('outline-style', 'solid');
    await expect(page.getByRole('switch').first()).toHaveCSS('cursor', 'pointer');
  });

  test('keyboard focus is visible on inputs, selects, switches and buttons', async ({ page }) => {
    await openEditor(page);
    const panel = page.locator('fieldset');
    const targets = {
      select: page.getByRole('combobox').first(),
      input: page.getByLabel('New Glyph Duration (ms)'),
      switch: page.getByRole('switch', { name: 'Enable Multi-Select' }),
      button: page.getByRole('button', { name: 'Read Instructions' })
    };
    // Tab once so that the browser treats later focus as keyboard focus.
    await page.keyboard.press('Tab');
    for (const [name, target] of Object.entries(targets)) {
      await target.focus();
      const area = name === 'button' ? target.locator('..') : panel;
      await expect(area).toHaveScreenshot(`focus-${name}.png`);
    }
  });
});

test.describe('settings', () => {
  test('device select lists every model and opens above the page', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('combobox').first().click();
    await expect(page.getByRole('option')).toHaveText([
      'Phone (1)',
      'Phone (1) | 15 Zone',
      'Phone (2)',
      'Phone (2a) / (2a) Plus',
      'Phone (3a) / (3a) Pro',
      'Phone (3) [Beta]'
    ]);
    await expect(page).toHaveScreenshot('device-select-open.png');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toBeHidden();
  });

  test('device select works from the keyboard', async ({ page }) => {
    await openEditor(page);
    const trigger = page.getByRole('combobox').first();
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('option', { name: 'Phone (1)', exact: true })).toBeFocused();
    for (const name of ['Phone (1) | 15 Zone', 'Phone (2)']) {
      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('option', { name, exact: true })).toBeFocused();
    }
    await page.keyboard.press('Enter');
    await expect(trigger).toHaveText('Phone (2)');
  });

  test('switches toggle by click, label and keyboard', async ({ page }) => {
    await openEditor(page);
    const zones = page.getByRole('switch', { name: 'Show Glyph Zones' });
    const initial = (await zones.getAttribute('aria-checked')) === 'true';
    await zones.click();
    await expect(zones).toBeChecked({ checked: !initial });
    await page.getByText('Show Glyph Zones').click();
    await expect(zones).toBeChecked({ checked: initial });
    await zones.focus();
    await page.keyboard.press('Space');
    await expect(zones).toBeChecked({ checked: !initial });
    await expect(page.locator('fieldset')).toHaveScreenshot('settings-scrolled.png');
  });

  test('invalid values show a toast', async ({ page }) => {
    await openEditor(page);
    await page.getByLabel('Timeline Row Height (px)').fill('5');
    const toast = page.locator('[data-sonner-toast]');
    await expect(toast).toContainText('Invalid Value - Timeline Row Height');
    await expect(toast).toHaveCSS('background-color', 'rgb(10, 10, 10)');
  });

  for (const [device, zoneCount] of [
    ['Phone (1)', 5],
    ['Phone (1) | 15 Zone', 15],
    ['Phone (2)', 33],
    ['Phone (2a) / (2a) Plus', 26],
    ['Phone (3a) / (3a) Pro', 36]
  ] as const) {
    test(`${device} shows ${zoneCount} timeline rows`, async ({ page }) => {
      await openEditor(page);
      if (device !== 'Phone (1)') await chooseDevice(page, device);
      await loadAudio(page);
      await expect(rows(page)).toHaveCount(zoneCount);
      await page.mouse.move(0, 0);
      await expect(page).toHaveScreenshot(`editor-${zoneCount}-zones.png`, {
        // Waveform and time ruler are drawn by wavesurfer, not by our styles.
        mask: [page.locator('#waveform, [part="timeline"]')]
      });
    });
  }
});

test.describe('audio trim popup', () => {
  test('sliders, checkbox and reset work', async ({ page }) => {
    await openEditor(page);
    const dialog = await openAudioPopup(page);
    await expect(page).toHaveScreenshot('audio-popup.png', { mask: [dialog.locator('canvas')] });

    const [start, end] = await dialog.getByRole('slider').all();
    await start.focus();
    for (let i = 0; i < 10; i++) await page.keyboard.press('ArrowRight');
    await expect(dialog.getByText('Start Time: 00:01')).toBeVisible();
    await end.focus();
    await page.keyboard.press('Home');
    await expect(dialog.getByText('End Time: 00:00')).toBeVisible();

    const loop = dialog.getByRole('checkbox');
    await dialog.getByText('Loop between trim points').click();
    await expect(loop).toBeChecked();
    await expect(loop).toHaveCSS('background-color', 'rgb(255, 255, 255)');

    await dialog.getByRole('button', { name: 'Reset' }).click();
    await expect(dialog.getByText('End Time: 00:05')).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Load Audio' })).toBeVisible();
  });

  test('slider can be dragged with the mouse', async ({ page }) => {
    await openEditor(page);
    const dialog = await openAudioPopup(page);
    const thumb = await box(dialog.getByRole('slider').first());
    await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + thumb.height / 2);
    await page.mouse.down();
    await page.mouse.move(thumb.x + 400, thumb.y + thumb.height / 2, { steps: 5 });
    await page.mouse.up();
    await expect(dialog.getByText('Start Time: 00:02')).toBeVisible();
  });
});

test.describe('timeline', () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await loadAudio(page);
  });

  test('blocks can be added, selected, moved and deleted', async ({ page }) => {
    await addBlock(page, 0, 100);
    await addBlock(page, 2, 300);
    const block = blocks(page).first();
    await block.click();
    await expect(block).toHaveAttribute('data-selected-block', 'true');
    await expect(block).toHaveCSS('outline-width', '3px');
    await expect(block).toHaveCSS('outline-style', 'solid');
    await expect(block).toHaveCSS('outline-color', 'rgb(220, 38, 38)');
    await page.mouse.move(0, 0);
    await expect(page).toHaveScreenshot('timeline-with-blocks.png');

    const before = await box(block);
    await page.mouse.move(before.x + 20, before.y + 15);
    await page.mouse.down();
    await page.mouse.move(before.x + 100, before.y + 15, { steps: 16 });
    await page.mouse.up();
    await expect.poll(async () => (await box(block)).x).toBeGreaterThan(before.x + 20);

    if ((await block.getAttribute('data-selected-block')) !== 'true') await block.click();
    await page.keyboard.press('Delete');
    await expect(blocks(page)).toHaveCount(1);
  });

  test('selected block can be trimmed with its handle', async ({ page }) => {
    // A new block starts out selected, which is what shows its trim handle.
    await addBlock(page, 0, 100);
    const block = blocks(page).first();
    const before = await box(block);
    const handle = await box(page.locator('[data-trim-handler="true"]'));
    await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
    await page.mouse.down();
    await page.mouse.move(handle.x + 60, handle.y + handle.height / 2, { steps: 12 });
    await page.mouse.up();
    await expect.poll(async () => (await box(block)).width).toBeGreaterThan(before.width + 20);
  });

  test('context menu changes effects and deletes', async ({ page }) => {
    await addBlock(page, 1, 200);
    const block = blocks(page).first();
    await block.click({ button: 'right' });
    await expect(page.getByRole('menuitem')).toHaveCount(13);
    await expect(page).toHaveScreenshot('block-context-menu.png');
    await page.getByRole('menuitem', { name: 'Strobe', exact: true }).click();
    await expect(block).toHaveAttribute('title', /Effect: Strobe/);
    await block.click({ button: 'right' });
    await page.getByRole('menuitem', { name: /Delete/ }).click();
    await expect(blocks(page)).toHaveCount(0);
  });

  test('heavy UI renders the same blocks', async ({ page }) => {
    await addBlock(page, 0, 100);
    await page.getByRole('switch', { name: 'Switch to Heavy UI?' }).click();
    await expect(page.locator('[title*="Start Time:"]')).toHaveCount(1);
    await page.mouse.move(0, 0);
    await expect(rows(page).first()).toHaveScreenshot('heavy-block.png');
  });

  test('toolbar copies, pastes, selects all and undoes', async ({ page }) => {
    await page.getByTitle('Add all the Glyphs of NP(1)').click();
    await expect(blocks(page)).toHaveCount(5);
    await page.getByRole('button', { name: 'select or unselect all button' }).click();
    await expect(page.locator('[data-selected-block="true"]')).toHaveCount(5);
    await page.getByRole('button', { name: 'delete button' }).click();
    await expect(blocks(page)).toHaveCount(0);
    await page.getByTitle('Undo Changes').click();
    await expect(blocks(page)).toHaveCount(5);
  });

  test('zoom widens the timeline and playback starts', async ({ page }) => {
    await addBlock(page, 0, 100);
    const block = blocks(page).first();
    const before = (await box(block)).width;
    await page.getByTitle('Zoom in timeline').click();
    await expect.poll(async () => (await box(block)).width).toBeCloseTo(before * 1.5, 0);
    // Zooming recreates the player, so wait for it before pressing play.
    await expect(page.locator('#loader-debug')).toHaveCount(0);
    await expect(page.locator('#playing_indicator')).toHaveAttribute('style', /margin-left: 0px/);
    await page.getByLabel('Toggle play or pause button').click();
    await expect(page.locator('#playing_indicator')).not.toHaveAttribute(
      'style',
      /margin-left: 0px/
    );
  });
});

test('double-clicking the waveform adds a loop, and again removes it', async ({ page }) => {
  await openEditor(page);
  await loadAudio(page);
  const region = page.locator('[part~="region"]');
  const wave = await box(page.locator('[part~="wrapper"]'));
  // Move a little between clicks: the first one puts the playhead under the cursor, and it would
  // otherwise swallow the second.
  const doubleClick = async (x: number) => {
    await page.mouse.click(wave.x + x, wave.y + 64);
    await page.mouse.move(wave.x + x + 4, wave.y + 64);
    await page.mouse.down({ clickCount: 2 });
    await page.mouse.up({ clickCount: 2 });
  };
  await doubleClick(100);
  await expect(region).toHaveCount(1);
  await expect(region).toContainText('Loop 1');
  await doubleClick(200);
  await expect(region).toHaveCount(0);
});

test.describe('more menu', () => {
  test.beforeEach(async ({ page }) => {
    await openEditor(page);
    await loadAudio(page);
  });

  test('menu opens with every entry', async ({ page }) => {
    await page.locator('[role="menubar"] [role="menuitem"]').click();
    await expect(page.getByRole('menu').getByRole('menuitem')).toHaveCount(7);
    await expect(page.getByRole('menu')).toHaveScreenshot('more-menu.png');
  });

  for (const [item, title, shot] of [
    [/Auto Generate/, /Auto Generating Glyphs/, 'auto-generate'],
    [/Edit Selected/, /Edit/, 'edit-selected'],
    [/Generate Glyphs \(Advanced\)/, /Generate Glyph Blocks/, 'generate'],
    [/Watermark/, /Watermark/, 'watermark']
  ] as const) {
    test(`${shot} dialog opens and cancels`, async ({ page }) => {
      await openMoreMenu(page, item);
      const dialog = page.getByRole('dialog', { name: title });
      await expect(dialog).toBeVisible();
      await expect(page).toHaveScreenshot(`dialog-${shot}.png`, {
        mask: [page.locator('#waveform')]
      });
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(dialog).toBeHidden();
      // Radix locks the body while a modal is open; a stuck lock makes the page unclickable.
      await expect(page.locator('body')).not.toHaveCSS('pointer-events', 'none');
    });
  }

  test('generate dialog creates blocks in the zone picked in its select', async ({ page }) => {
    await openMoreMenu(page, /Generate Glyphs \(Advanced\)/);
    const dialog = page.getByRole('dialog', { name: /Generate Glyph Blocks/ });
    await dialog.getByRole('combobox').first().click();
    await page.getByRole('option', { name: '3', exact: true }).click();
    await dialog.getByLabel('Generate Till (ms)').fill('3000');
    await dialog.getByRole('button', { name: 'Generate' }).click();
    await expect(rows(page).nth(2).locator('[data-drag-handler="true"]')).toHaveCount(3);
    await expect(blocks(page)).toHaveCount(3);
  });

  test('project JSON survives an export and import', async ({ page }) => {
    await addBlock(page, 0, 100);
    await addBlock(page, 3, 200);
    const download = page.waitForEvent('download');
    await openMoreMenu(page, /Export Project/);
    const file = await (await download).path();
    const saved = JSON.parse(readFileSync(file, 'utf8'));
    expect(Object.values<unknown[]>(saved).map((row) => row.length)).toEqual([1, 0, 0, 1, 0]);

    await page.getByRole('button', { name: 'select or unselect all button' }).click();
    await page.getByRole('button', { name: 'delete button' }).click();
    await expect(blocks(page)).toHaveCount(0);

    const chooser = page.waitForEvent('filechooser');
    await openMoreMenu(page, /Import Project/);
    await (
      await chooser
    ).setFiles({
      name: 'project.json',
      mimeType: 'application/json',
      buffer: readFileSync(file)
    });
    await expect(blocks(page)).toHaveCount(2);
  });
});

test('saving writes an .ogg with the glyph data inside', async ({ page }) => {
  await openEditor(page);
  await loadAudio(page);
  await page.getByTitle('Add all the Glyphs of NP(1)').click();
  const download = page.waitForEvent('download');
  await page.getByTitle('Save audio').click();
  const saved = await download;
  expect(saved.suggestedFilename()).toMatch(/^glyph_tone_.*\.ogg$/);

  const { columns, rowCount, lit } = readGlyphs(await saved.path());
  expect(columns).toBe(5);
  expect(rowCount).toBeGreaterThan(290);
  expect(lit).toBeGreaterThan(100);
  await expect(page.getByRole('dialog', { name: /Saving/ })).toBeHidden();
});

test('a saved .ogg can be loaded again with its glyphs', async ({ page }, testInfo) => {
  await openEditor(page);
  await loadAudio(page);
  await page.getByTitle('Add all the Glyphs of NP(1)').click();
  const download = page.waitForEvent('download');
  await page.getByTitle('Save audio').click();
  const exported = testInfo.outputPath('exported.ogg');
  await (await download).saveAs(exported);

  await page.getByTitle('Close audio').click();
  await loadAudio(page, exported);
  await expect(blocks(page)).toHaveCount(5);
  await expect(blocks(page).first()).toHaveAttribute('title', /Effect: Unkown \/ Imported/);
});

/** Reads the AUTHOR tag back out of an exported file and decodes it to CSV. */
function readGlyphs(file: string) {
  const text = readFileSync(file).toString('latin1');
  expect(text.startsWith('OggS')).toBe(true);
  const base64 = /AUTHOR=([A-Za-z0-9+/=\n]+)/i.exec(text)![1].replace(/\n/g, '');
  const csv = inflateSync(Buffer.from(base64, 'base64')).toString();
  const lines = csv.trim().split(/\r?\n/);
  const values = lines.map((line) => line.split(',').filter((v) => v.trim() !== ''));
  return {
    columns: values[0].length,
    rowCount: lines.length,
    lit: values.flat().filter((v) => Number(v) > 0).length
  };
}
