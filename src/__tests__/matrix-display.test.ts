import { describe, expect, it } from 'vitest';
import { applyToneMap, createToneMap, defaultDisplaySettings } from '@/matrix/lib/display_settings';
import { framesToCsv } from '@/matrix/lib/export_frames';
import { createFrame, PIXELS } from '@/matrix/lib/matrix';

const settings = { ...defaultDisplaySettings('audio'), threshold: 0 };

describe('matrix', () => {
  it('has LEDs exactly where the phone has them', () => {
    const ranges = [
      [9, 15],
      [32, 42],
      [55, 69],
      [79, 95],
      [103, 121],
      [127, 147],
      [152, 172],
      [176, 198],
      [201, 223],
      [225, 399],
      [401, 423],
      [426, 448],
      [452, 472],
      [477, 497],
      [503, 521],
      [529, 545],
      [555, 569],
      [582, 592],
      [609, 615]
    ];
    const visible = PIXELS.flatMap((pixel, index) => (pixel.visible ? [index] : []));
    expect(visible).toEqual(
      ranges.flatMap(([from, to]) => Array.from({ length: to - from + 1 }, (_, i) => from + i))
    );
    expect(visible).toHaveLength(489);
  });
});

describe('tone map', () => {
  it('leaves brightness alone at the neutral settings', () => {
    const toneMap = createToneMap(settings);
    toneMap.forEach((level, input) => expect(level).toBeCloseTo(input, 6));
  });

  it('spreads levels around mid grey without inverting when contrast goes up', () => {
    const toneMap = createToneMap({ ...settings, contrast: 1.5 });
    expect(toneMap[128]).toBe(128);
    expect(toneMap[100]).toBe(86);
    expect(toneMap[200]).toBe(236);
    expect(toneMap[255]).toBe(255);
  });

  it('applies brightness, gamma and inversion', () => {
    expect(createToneMap({ ...settings, brightness: 20 })[100]).toBeCloseTo(120);
    expect(createToneMap({ ...settings, gamma: 2 })[64]).toBeCloseTo(255 * Math.sqrt(64 / 255));
    expect(createToneMap({ ...settings, inversion: true })[55]).toBeCloseTo(200);
  });

  it('switches off levels up to the threshold and keeps the others', () => {
    const toneMap = createToneMap(defaultDisplaySettings('video'));
    expect(toneMap[128]).toBe(0);
    expect(toneMap[129]).toBeCloseTo(129);
  });
});

describe('CSV', () => {
  const [off, half, full] = [0, 128, 255].map((level) => createFrame().fill(level));

  it('has one line per frame with 625 values', () => {
    const lines = framesToCsv([off, half, full], settings).split('\r\n');
    expect(lines).toHaveLength(3);
    lines.forEach((line) => expect(line).toMatch(/^(\d+,){625}$/));
  });

  it('scales to 0-4095 and leaves positions without an LED at 0', () => {
    const [line] = framesToCsv([half], settings).split('\r\n');
    const values = line.split(',').slice(0, 625).map(Number);
    expect(values[0]).toBe(0);
    expect(values[312]).toBe(Math.round((128 / 255) * 4095));
    expect(values.filter((value) => value > 0)).toHaveLength(489);
  });

  it('exports what the preview shows, including the threshold', () => {
    const frame = createFrame().map((_, index) => index % 256);
    const strict = { ...settings, threshold: 100, brightness: 10, contrast: 1.2 };
    const preview = applyToneMap(frame, createToneMap(strict));
    const exported = framesToCsv([frame], strict).split(',').slice(0, 625).map(Number);
    expect(exported).toEqual(preview.map((level) => Math.round((level / 255) * 4095)));
    expect(exported.some((value) => value > 0 && value < 4095)).toBe(true);
  });
});
