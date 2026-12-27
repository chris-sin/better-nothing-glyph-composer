import { readFileSync } from 'fs';
import { inflateSync } from 'zlib';
import type { Locator } from '@playwright/test';
import {
  addBlock,
  audioFixture,
  blocks,
  chooseDevice,
  expect,
  inZone,
  loadAudio,
  movePlayhead,
  openAudioPopup,
  openEditor,
  openMoreMenu,
  openTab,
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

  test('help and settings are one click away', async ({ page }) => {
    await openEditor(page);
    await openTab(page, 'Help');
    await expect(page.getByRole('heading', { name: 'Put it on your phone' })).toBeVisible();
    await expect(page).toHaveScreenshot('tab-help.png');
    await openTab(page, 'Settings');
    await expect(page).toHaveScreenshot('tab-settings.png');
  });

  test('nothing can be edited or exported before there is a song', async ({ page }) => {
    await openEditor(page);
    for (const name of ['Export', 'All lights']) {
      await expect(page.getByRole('button', { name })).toBeDisabled();
    }
    await openTab(page, 'Auto');
    await expect(page.getByRole('button', { name: 'Make the light show' })).toBeDisabled();
    await expect(page.getByLabel('Toggle play or pause button')).toBeDisabled();
    await page.locator('[role="menubar"] [role="menuitem"]').click();
    await expect(page.getByRole('menuitem', { name: /Export Project/ })).toBeDisabled();
  });

  test('a song can be dropped anywhere on the page', async ({ page }) => {
    await openEditor(page);
    const data = await page.evaluateHandle(
      (bytes) => {
        const transfer = new DataTransfer();
        transfer.items.add(
          new File([new Uint8Array(bytes)], 'dropped.mp3', { type: 'audio/mpeg' })
        );
        return transfer;
      },
      [...readFileSync(audioFixture)]
    );
    await page.dispatchEvent('main', 'dragover', { dataTransfer: data });
    await expect(page.getByText('Drop it anywhere')).toBeVisible();
    await page.dispatchEvent('main', 'drop', { dataTransfer: data });
    await expect(page.getByText('Drop it anywhere')).toBeHidden();
    await expect(page.getByRole('dialog', { name: 'Trim your song' })).toBeVisible();
  });
});

test.describe('interaction styles', () => {
  test('buttons show a pointer and keyboard focus is visible', async ({ page }) => {
    await openEditor(page);
    const targets = {
      button: page.getByRole('button', { name: 'Choose a song' }),
      radio: page.getByRole('radio', { name: 'Phone (2)', exact: true }),
      input: page.getByLabel('Duration (ms)'),
      switch: page.getByRole('switch').first(),
      tab: page.getByRole('tab', { name: 'Help' })
    };
    // Tab once so that the browser treats later focus as keyboard focus.
    await page.keyboard.press('Tab');
    for (const [name, target] of Object.entries(targets)) {
      if (name !== 'input') await expect(target).toHaveCSS('cursor', 'pointer');
      await target.focus();
      await expect(target).not.toHaveCSS('box-shadow', 'none');
    }
  });
});

test.describe('choosing a phone', () => {
  test('works from the keyboard', async ({ page }) => {
    await openEditor(page);
    await page.getByRole('radio', { name: 'Phone (1)', exact: true }).focus();
    const next = page.getByRole('radio', { name: 'Phone (2)', exact: true });
    await page.keyboard.press('ArrowRight');
    await expect(next).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(next).toBeChecked();
    await expect(rows(page)).toHaveCount(33);
  });

  for (const [phone, version, count] of [
    ['Phone (4a)', null, 6],
    ['Phone (4a)', '+ red light', 7],
    ['Phone (4b)', null, 4]
  ] as const) {
    test(`${phone} ${version ?? ''} has a row for each of its ${count} lights`, async ({
      page
    }) => {
      await openEditor(page);
      await loadAudio(page);
      await chooseDevice(page, phone);
      if (version) await chooseDevice(page, version);
      await expect(rows(page)).toHaveCount(count);

      // The lights are small and close together, so make sure that a tap adds to the right one.
      const lights = page.locator('svg[aria-label="Back of the phone with its lights"] g.group');
      await expect(lights).toHaveCount(count);
      for (const zone of [2, count - 1]) {
        const { x, y, width, height } = await box(lights.nth(zone).locator('path').first());
        await page.mouse.click(x + width / 2, y + height / 2);
        await expect(inZone(page, zone)).toHaveCount(1);
      }
      await expect(blocks(page)).toHaveCount(2);
    });
  }

  test('Phone (2a) and (2a) Plus share their blocks', async ({ page }) => {
    await openEditor(page);
    await loadAudio(page);
    await chooseDevice(page, 'Phone (2a)');
    await page.getByTitle('Add to light 2 (key 2)').click();
    await chooseDevice(page, '(2a) Plus');
    await expect(blocks(page)).toHaveCount(1);
    await expect(page.getByText('Phone (2a) Plus · 26 zones · 1 block')).toBeVisible();
  });

  test('asks before removing blocks', async ({ page }) => {
    await openEditor(page);
    await loadAudio(page);
    await addBlock(page, 0, 100);
    await page.getByRole('radio', { name: 'Phone (2)', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Switch to Phone (2)?' });
    await dialog.getByRole('button', { name: 'Keep editing' }).click();
    await expect(dialog).toBeHidden();
    await expect(blocks(page)).toHaveCount(1);
    await expect(rows(page)).toHaveCount(5);

    await page.getByRole('radio', { name: 'Phone (2)', exact: true }).click();
    await dialog.getByRole('button', { name: 'Remove and switch' }).click();
    await expect(rows(page)).toHaveCount(33);
    await expect(blocks(page)).toHaveCount(0);
  });

  for (const [device, zoneCount] of [
    ['Phone (1)', 5],
    ['15 zones', 15],
    ['Phone (2)', 33],
    ['Phone (2a)', 26],
    ['Phone (3a)', 36]
  ] as const) {
    test(`${device} shows ${zoneCount} timeline rows`, async ({ page }) => {
      await openEditor(page);
      await chooseDevice(page, device);
      await loadAudio(page);
      await expect(rows(page)).toHaveCount(zoneCount);
      await page.mouse.move(0, 0);
      await expect(page).toHaveScreenshot(`editor-${zoneCount}-zones.png`);
    });
  }
});

test.describe('the phone', () => {
  const targets = 'svg[aria-label^="Back of the phone"] g.group';

  test('tapping its lights adds blocks, which then light up', async ({ page }) => {
    await openEditor(page);
    await chooseDevice(page, 'Phone (2)');
    await loadAudio(page);
    const lights = page.locator(targets);
    await expect(lights).toHaveCount(11);
    // The fourth light is the ring at the top right, with 16 zones of its own.
    await lights.nth(3).locator('path').first().dispatchEvent('click');
    await expect(blocks(page)).toHaveCount(16);

    const glow = page.locator('g[filter] path');
    await expect.poll(() => glow.nth(3).evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
    await expect(glow.nth(0)).toHaveCSS('opacity', '0');
  });

  test('zone labels are the row numbers next to the lights', async ({ page }) => {
    await openEditor(page);
    await chooseDevice(page, 'Phone (2a)');
    const labels = page.locator(`${targets} text`);
    await expect(labels).toHaveCount(0);
    await page.getByRole('button', { name: 'Zone labels' }).click();
    await expect(labels).toHaveText(['1', '2', '3']);
  });
});

test('invalid settings show a toast', async ({ page }) => {
  await openEditor(page);
  await openTab(page, 'Settings');
  await page.getByLabel('Row height (px)').fill('5');
  await page.keyboard.press('Enter');
  const toast = page.locator('[data-sonner-toast]');
  await expect(toast).toContainText('Invalid Value - Row height');
  await expect(toast).toHaveCSS('background-color', 'rgb(8, 8, 10)');
});

test('the timeline can be made higher', async ({ page }) => {
  await openEditor(page);
  const handle = page.getByRole('separator', { name: 'Timeline height' });
  const before = (await box(handle)).y;
  await page.mouse.move(300, before);
  await page.mouse.down();
  await page.mouse.move(300, before - 100, { steps: 5 });
  await page.mouse.up();
  expect((await box(handle)).y).toBeCloseTo(before - 100, -1);
  await handle.press('ArrowDown');
  expect((await box(handle)).y).toBeGreaterThan(before - 90);
  await handle.dblclick();
  expect((await box(handle)).y).toBeCloseTo(before, -1);
});

test('the phone can float over the timeline', async ({ page }) => {
  await openEditor(page);
  await chooseDevice(page, 'Phone (2)');
  await loadAudio(page);
  const timeline = page.locator('main .overflow-auto');
  const docked = await box(timeline);
  await page.getByRole('button', { name: 'Float' }).click();
  expect((await box(timeline)).height).toBeGreaterThan(docked.height + 150);

  const phone = page.getByRole('group', { name: 'Floating phone' });
  const before = await box(phone);
  const drag = async (title: string, by: number) => {
    const grip = await box(phone.getByTitle(title));
    const [x, y] = [grip.x + grip.width / 2, grip.y + grip.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + by, y + by, { steps: 5 });
    await page.mouse.up();
  };
  await drag('Drag to move', -100);
  const moved = await box(phone);
  expect(moved.x).toBeCloseTo(before.x - 100, -1);
  expect(moved.y).toBeCloseTo(before.y - 100, -1);
  await drag('Drag to resize', 60);
  expect((await box(phone)).height).toBeLessThan(before.height - 40);

  // It never leaves the page, and its lights still work.
  await drag('Drag to move', 2000);
  const main = await box(page.locator('main'));
  const corner = await box(phone);
  expect(corner.x + corner.width).toBeLessThanOrEqual(main.x + main.width + 1);
  expect(corner.y + corner.height).toBeLessThanOrEqual(main.y + main.height + 1);
  const light = await box(phone.locator('g.group').nth(2).locator('path').first());
  await page.mouse.click(light.x + light.width / 2, light.y + light.height / 2);
  await expect(inZone(page, 2)).toHaveCount(1);

  await page.getByRole('button', { name: 'Dock', exact: true }).click();
  await expect(phone).toBeHidden();
  expect((await box(timeline)).height).toBeCloseTo(docked.height, -1);
});

for (const [name, width, height] of [
  ['a large', 1280, 720],
  ['a small', 390, 844]
] as const) {
  test(`the side panel can be hidden and shown on ${name} screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openEditor(page);
    const main = await box(page.locator('main'));
    const song = page.getByRole('region', { name: 'Song' });
    await page.getByRole('button', { name: 'Hide the side panel' }).click();
    await expect(song).toBeHidden();
    if (width > 1024) {
      expect((await box(page.locator('main'))).width).toBeGreaterThan(main.width + 250);
    }
    await page.getByRole('button', { name: 'Show the side panel' }).click();
    await expect(song).toBeVisible();

    // Any tab opens it too, also the one that was open.
    for (const tab of ['Create', 'Help'] as const) {
      await page.getByRole('button', { name: 'Hide the side panel' }).click();
      await openTab(page, tab);
      await expect(page.getByRole('tabpanel', { name: tab })).toBeVisible();
    }
  });
}

test.describe('audio trim popup', () => {
  const grip = (dialog: Locator, name: string) => dialog.getByRole('slider', { name });
  const valueOf = async (slider: Locator) => Number(await slider.getAttribute('aria-valuenow'));

  test('the ends move with the keyboard and the whole song comes back', async ({ page }) => {
    await openEditor(page);
    const dialog = await openAudioPopup(page);
    await expect(page).toHaveScreenshot('audio-popup.png', { mask: [dialog.locator('canvas')] });
    const whole = dialog.getByRole('radio', { name: 'Whole song' });
    await expect(whole).toBeChecked();
    await expect(dialog.getByRole('radio', { name: '30 seconds' })).toBeDisabled();

    await grip(dialog, 'Start').focus();
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Shift+ArrowRight');
    await expect(dialog.getByText('Start 0:01.5')).toBeVisible();
    await expect(whole).not.toBeChecked();
    await grip(dialog, 'End').focus();
    await page.keyboard.press('Home');
    await expect(dialog.getByText('End 0:02.5')).toBeVisible();
    await expect(dialog.getByText('1.0 s selected')).toBeVisible();

    await whole.click();
    await expect(dialog.getByText('Start 0:00.0')).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Choose a song' })).toBeVisible();
  });

  test('the ends and the part between them can be dragged', async ({ page }) => {
    await openEditor(page);
    const dialog = await openAudioPopup(page);
    const [start, end] = [grip(dialog, 'Start'), grip(dialog, 'End')];
    const song = await box(dialog.locator('canvas'));
    const drag = async (target: Locator, distance: number) => {
      const { x, y, width, height } = await box(target);
      await page.mouse.move(x + width / 2, y + height / 2);
      await page.mouse.down();
      await page.mouse.move(x + width / 2 + distance, y + height / 2, { steps: 5 });
      await page.mouse.up();
    };
    const duration = await valueOf(end);
    await drag(start, song.width / 2);
    expect(await valueOf(start)).toBeCloseTo(duration / 2, 1);
    expect(await valueOf(end)).toBe(duration);

    await drag(dialog.getByTestId('trim-part'), -song.width / 4);
    expect(await valueOf(start)).toBeCloseTo(duration / 4, 1);
    expect(await valueOf(end)).toBeCloseTo((duration * 3) / 4, 1);

    // The editor gets just that part.
    await dialog.getByRole('button', { name: 'Continue' }).click();
    await expect(page.getByText(` / ${(duration / 2).toFixed(1)}`)).toBeVisible();
  });

  test('takes 30 seconds of a long song in one click', async ({ page }) => {
    await openEditor(page);
    // 90 seconds of silence: 8-bit mono at 8 kHz.
    const size = 90 * 8000;
    const header = Buffer.alloc(44);
    header.write('RIFF', 0);
    header.writeUInt32LE(36 + size, 4);
    header.write('WAVEfmt ', 8);
    [16, 0x10001, 8000, 8000, 0x80001].forEach((v, i) => header.writeUInt32LE(v, 16 + i * 4));
    header.write('data', 36);
    header.writeUInt32LE(size, 40);
    const buffer = Buffer.concat([header, Buffer.alloc(size, 128)]);
    const dialog = await openAudioPopup(page, { name: 'long.wav', mimeType: 'audio/wav', buffer });

    await grip(dialog, 'Start').focus();
    for (let i = 0; i < 2; i++) await page.keyboard.press('Shift+PageUp');
    const ringtone = dialog.getByRole('radio', { name: '30 seconds' });
    await ringtone.click();
    await expect(ringtone).toBeChecked();
    await expect(dialog.getByText('Start 0:20.0')).toBeVisible();
    await expect(dialog.getByText('End 0:50.0')).toBeVisible();
    // Near the end of the song, the part moves back to stay that long.
    await dialog.getByRole('radio', { name: 'Whole song' }).click();
    await grip(dialog, 'Start').focus();
    await page.keyboard.press('End');
    await ringtone.click();
    await expect(dialog.getByText('Start 1:00.0')).toBeVisible();
    await expect(dialog.getByText('End 1:30.0')).toBeVisible();
  });

  test('plays the part, once or in a loop', async ({ page }) => {
    await openEditor(page);
    const dialog = await openAudioPopup(page);
    const time = () =>
      dialog.locator('audio').evaluate((audio: HTMLAudioElement) => audio.currentTime);
    await grip(dialog, 'Start').focus();
    await page.keyboard.press('PageUp');
    await grip(dialog, 'End').focus();
    await page.keyboard.press('Home');

    const play = dialog.getByRole('button', { name: 'Play' });
    await play.click();
    await expect(dialog.getByRole('button', { name: 'Pause' })).toBeVisible();
    await expect(play).toBeVisible();
    expect(await time()).toBeCloseTo(1, 1);

    await dialog.getByRole('button', { name: 'Loop' }).click();
    await play.click();
    await page.waitForTimeout(1500);
    await expect(dialog.getByRole('button', { name: 'Pause' })).toBeVisible();
    expect(await time()).toBeLessThan(2.1);

    await dialog.getByRole('button', { name: 'Stop' }).click();
    await expect(play).toBeVisible();
    await expect.poll(time).toBeCloseTo(1, 2);
  });

  test('a click on the song moves the playhead, also outside the part', async ({ page }) => {
    await openEditor(page);
    const dialog = await openAudioPopup(page);
    const time = () =>
      dialog.locator('audio').evaluate((audio: HTMLAudioElement) => audio.currentTime);
    const duration = await valueOf(grip(dialog, 'End'));
    const song = await box(dialog.locator('canvas'));
    const clickAt = (share: number) =>
      page.mouse.click(song.x + song.width * share, song.y + song.height / 2);
    await clickAt(0.5);
    await expect.poll(time).toBeCloseTo(duration / 2, 1);
    await grip(dialog, 'End').focus();
    await page.keyboard.press('Home');
    await clickAt(0.8);
    await expect.poll(time).toBeCloseTo(duration * 0.8, 1);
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
    const block = inZone(page, 0);
    await block.click();
    await expect(block).toHaveAttribute('data-selected-block', 'true');
    await expect(block).toHaveCSS('outline-width', '2px');
    await expect(block).toHaveCSS('outline-style', 'solid');
    await expect(block).toHaveCSS('outline-color', 'rgb(215, 25, 33)');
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
    const handle = await box(page.locator('[data-trim-handler="end"]'));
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
    await expect(page.getByRole('menuitem')).toHaveCount(5);
    await expect(page.getByRole('menuitemradio')).toHaveCount(12);
    await expect(page).toHaveScreenshot('block-context-menu.png');
    await page.getByRole('menuitemradio', { name: 'Strobe', exact: true }).click();
    await expect(block).toHaveAttribute('title', /Effect: Strobe/);
    await block.click({ button: 'right' });
    await page.getByRole('menuitem', { name: /Delete/ }).click();
    await expect(blocks(page)).toHaveCount(0);
  });

  test('blocks can be shown with or without their brightness', async ({ page }) => {
    await addBlock(page, 0, 100);
    await expect(blocks(page).locator('svg')).toHaveCount(1);
    await openTab(page, 'Settings');
    await page.getByRole('switch', { name: 'Show brightness in blocks' }).click();
    await expect(blocks(page).locator('svg')).toHaveCount(0);
    await expect(blocks(page)).toHaveCount(1);
  });

  test('toolbar copies, pastes, selects all and undoes', async ({ page }) => {
    await page.getByTitle('Add blocks to all lights').click();
    await expect(blocks(page)).toHaveCount(5);
    const all = page.getByRole('button', { name: /^Select (all|none)$/ });
    await all.click(); // New blocks are selected already.
    await expect(page.locator('[data-selected-block="true"]')).toHaveCount(0);
    await all.click();
    await expect(page.locator('[data-selected-block="true"]')).toHaveCount(5);
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(blocks(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(blocks(page)).toHaveCount(5);
  });

  test('zoom widens the timeline and playback starts', async ({ page }) => {
    await addBlock(page, 0, 100);
    const block = blocks(page).first();
    const before = (await box(block)).width;
    await page.getByTitle('Zoom in timeline').click();
    await expect.poll(async () => (await box(block)).width).toBeCloseTo(before * 1.5, 0);
    await movePlayhead(page, 150);
    await expect(page.locator('#playing_indicator')).toHaveAttribute('style', /margin-left: 150px/);
    await page.getByLabel('Toggle play or pause button').click();
    await expect(page.locator('#playing_indicator')).not.toHaveAttribute(
      'style',
      /margin-left: 150px/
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
    await page.mouse.click(wave.x + x, wave.y + 28);
    await page.mouse.move(wave.x + x + 4, wave.y + 28);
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
    await expect(page.getByRole('menu').getByRole('menuitem')).toHaveCount(5);
    await expect(page.getByRole('menu')).toHaveScreenshot('more-menu.png');
  });

  for (const [item, title, shot] of [
    [/Generate Glyphs \(Advanced\)/, /Generate Glyph Blocks/, 'generate'],
    [/Watermark/, /Watermark/, 'watermark']
  ] as const) {
    test(`${shot} dialog opens and cancels`, async ({ page }) => {
      await openMoreMenu(page, item);
      const dialog = page.getByRole('dialog', { name: title });
      await expect(dialog).toBeVisible();
      await expect(page).toHaveScreenshot(`dialog-${shot}.png`);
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
    await expect(page.locator('[data-zone="2"]')).toHaveCount(3);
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

    await page.getByRole('button', { name: /^Select (all|none)$/ }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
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
  await page.getByTitle('Add blocks to all lights').click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  const saved = await download;
  expect(saved.suggestedFilename()).toMatch(/^glyph_tone_.*\.ogg$/);

  const { columns, rowCount, lit } = readGlyphs(await saved.path());
  expect(columns).toBe(5);
  expect(rowCount).toBeGreaterThan(290);
  expect(lit).toBeGreaterThan(100);
  const ready = page.getByRole('dialog', { name: 'Your ringtone is ready' });
  await expect(ready.getByRole('listitem')).toHaveCount(5);
  await ready.getByRole('button', { name: 'Done' }).click();
  await expect(ready).toBeHidden();
});

for (const [phone, version, codename, columns] of [
  ['Phone (2a)', '(2a) Plus', 'PacmanPro', 26],
  ['Phone (4a)', '+ red light', 'Frogger', 7],
  ['Phone (4b)', null, 'SuperContra', 4]
] as const) {
  test(`a file for ${version ?? phone} says which phone it is for`, async ({ page }) => {
    await openEditor(page);
    await loadAudio(page);
    await chooseDevice(page, phone);
    if (version) await chooseDevice(page, version);
    await page.getByTitle('Add blocks to all lights').click();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export' }).click();
    const file = await (await download).path();
    expect(readGlyphs(file).columns).toBe(columns);
    const text = readFileSync(file).toString('latin1');
    expect(text).toContain(`COMPOSER=v1-${codename} Glyph Composer`);
    expect(text).toContain(`CUSTOM2=${columns}cols`);
    expect(text).toContain('ALBUM=BNGC v2');
  });
}

test('a saved .ogg can be loaded again with its glyphs', async ({ page }, testInfo) => {
  await openEditor(page);
  await loadAudio(page);
  await page.getByTitle('Add blocks to all lights').click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  const exported = testInfo.outputPath('exported.ogg');
  await (await download).saveAs(exported);

  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByTitle('Close audio').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await expect(blocks(page)).toHaveCount(0);
  await loadAudio(page, exported);
  await expect(blocks(page)).toHaveCount(5);
  await expect(blocks(page).first()).toHaveAttribute('title', /Effect: Imported light/);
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
