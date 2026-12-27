import { readFile } from 'fs/promises';
import type { Page } from '@playwright/test';
import { addBlock, expect, inZone, openAudioPopup, openEditor, test } from './fixtures';
import { readGlyphRows, readTag } from './glyph_file';

const RATE = 44_100;
const SONG_SECONDS = 8;
const BEEPS = [2, 3, 4.5, 6];
const TRIM = 1.5;
const FRAME_MS = 16.666;

/** A silent mono WAV file with a beep of 100 ms at each of `BEEPS`. */
function makeSong(): Buffer {
  const size = SONG_SECONDS * RATE * 2;
  const wav = Buffer.alloc(44 + size);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + size, 4);
  wav.write('WAVEfmt ', 8);
  [16, 0x10001, RATE, RATE * 2, 0x100002].forEach((v, i) => wav.writeUInt32LE(v, 16 + i * 4));
  wav.write('data', 36);
  wav.writeUInt32LE(size, 40);
  for (const beep of BEEPS) {
    for (let i = 0; i < RATE / 10; i++) {
      const sample = 20_000 * Math.sin((2 * Math.PI * 1000 * i) / RATE);
      wav.writeInt16LE(Math.round(sample), 44 + (beep * RATE + i) * 2);
    }
  }
  return wav;
}

async function openTrimmedSong(page: Page) {
  await openEditor(page);
  const dialog = await openAudioPopup(page, {
    name: 'beeps.wav',
    mimeType: 'audio/wav',
    buffer: makeSong()
  });
  await dialog.getByRole('slider', { name: 'Start' }).focus();
  await page.keyboard.press('Shift+ArrowRight');
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
  await expect(dialog.getByText('Start 0:01.5')).toBeVisible();
  await dialog.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByLabel('Toggle play or pause button')).toBeEnabled();
}

type Block = { row: number; start: number; duration: number; brightness?: number; effect?: string };

/** Adds a block `x` pixels from the left edge, then types its exact values. */
async function placeBlock(page: Page, x: number, block: Block) {
  const { row, start, duration, brightness = 100, effect } = block;
  await addBlock(page, row, x);
  const panel = page.getByRole('region', { name: 'Selected blocks' });
  for (const [label, value] of [
    ['Duration (ms)', duration],
    ['Start (ms)', start],
    ['Brightness (%)', brightness]
  ] as const) {
    await panel.getByLabel(label).fill(String(value));
    await page.keyboard.press('Enter');
    await expect(panel.getByLabel(label)).toHaveValue(String(value));
  }
  if (!effect) return;
  await panel.getByRole('combobox').click();
  await page.getByRole('option', { name: effect, exact: true }).click();
}

async function exportFile(page: Page): Promise<Buffer> {
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export' }).click();
  return readFile(await (await download).path());
}

/** Decodes the sound and gives the time in ms at which each beep begins. */
const findBeeps = (page: Page, file: Buffer) =>
  page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    const audio = await new OfflineAudioContext(1, 1, 48_000).decodeAudioData(bytes.buffer);
    const beeps: number[] = [];
    let lastLoud = -Infinity;
    audio.getChannelData(0).forEach((sample, i) => {
      if (Math.abs(sample) < 0.1) return;
      if (i - lastLoud > 4800) beeps.push(i / 48);
      lastLoud = i;
    });
    return beeps;
  }, file.toString('base64'));

/** The first lit frame of a zone, and the brightness from there to its last lit frame. */
function readLight(rows: number[][], zone: number) {
  const values = rows.map((row) => row[zone]);
  const start = values.findIndex((value) => value > 0);
  return { start, values: values.slice(start, values.findLastIndex((value) => value > 0) + 1) };
}

const constant = (length: number, value = 4095) => new Array<number>(length).fill(value);

test('the exported lights and sound are where they were in the editor', async ({ page }) => {
  await openTrimmedSong(page);
  // Every light starts with a beep, counted from where the song was cut.
  await placeBlock(page, 60, { row: 0, start: 500, duration: 100 });
  await placeBlock(page, 200, { row: 1, start: 1500, duration: 100, brightness: 50 });
  await placeBlock(page, 350, { row: 2, start: 3000, duration: 600, effect: 'Fade Out' });
  await placeBlock(page, 550, { row: 3, start: 4500, duration: 1000, effect: 'Strobe' });
  const file = await exportFile(page);

  const rows = readGlyphRows(file);
  expect(rows).toHaveLength(Math.floor(((SONG_SECONDS - TRIM) * 1000) / FRAME_MS));
  expect(rows.every((row) => row.length === 5)).toBe(true);
  expect(readLight(rows, 0)).toEqual({ start: 30, values: constant(6) });
  expect(readLight(rows, 1)).toEqual({ start: 90, values: constant(6, 2048) });
  const fade = readLight(rows, 2);
  expect([fade.start, fade.values.length]).toEqual([180, 36]);
  // Halves can be rounded either way.
  fade.values.forEach((value, i) => {
    expect(Math.abs(value - 4095 * (1 - i / 36))).toBeLessThanOrEqual(0.51);
  });
  expect(readLight(rows, 3)).toEqual({
    start: 270,
    values: [...constant(14), ...constant(15, 0), ...constant(15), ...constant(15, 0), 4095]
  });
  expect(rows.every((row) => row[4] === 0)).toBe(true);

  const beeps = await findBeeps(page, file);
  expect(beeps).toHaveLength(BEEPS.length);
  beeps.forEach((beep, zone) => {
    const light = readLight(rows, zone).start * FRAME_MS;
    expect(Math.abs(beep - light), `ms between beep ${zone + 1} and its light`).toBeLessThan(
      FRAME_MS
    );
  });

  expect(readTag(file, 'COMPOSER')).toBe('v1-Spacewar Glyph Composer');
  expect(readTag(file, 'CUSTOM2')).toBe('5cols');
  expect(readTag(file, 'TITLE')).toBe('glyph_tone');
});

test('blocks that touch are exported without a dark frame between them', async ({ page }) => {
  await openTrimmedSong(page);
  // These times are between two frames, as they are after dragging.
  await placeBlock(page, 130, { row: 4, start: 1015, duration: 505 });
  await placeBlock(page, 400, { row: 4, start: 1520, duration: 505 });
  await expect(inZone(page, 4)).toHaveCount(2);
  const rows = readGlyphRows(await exportFile(page));
  expect(readLight(rows, 4)).toEqual({ start: 60, values: constant(61) });
});
