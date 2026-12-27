import { describe, expect, it } from 'vitest';
import { applyToneMap, createToneMap, defaultDisplaySettings } from '@/matrix/lib/display_settings';
import { csvToFrames, levelsToCsv } from '@/matrix/lib/export_frames';
import { createFrame, type Frame, MATRICES } from '@/matrix/lib/matrix';
import { paintMatrix } from '@/matrix/lib/paint_matrix';

const { NP3, NP4a_Pro } = MATRICES;
const settings = { ...defaultDisplaySettings('audio'), threshold: 0 };

describe('matrix', () => {
  // Source: "9_Technical Details.md" of SebiAi/custom-nothing-glyph-tools.
  const PHONE_3 = [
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
  const PHONE_4A_PRO = [
    [4, 8],
    [15, 23],
    [27, 37],
    [40, 50],
    [52, 116],
    [118, 128],
    [131, 141],
    [145, 153],
    [160, 164]
  ];

  it.each([
    ['Phone (3)', NP3, PHONE_3, 489],
    ['Phone (4a) Pro', NP4a_Pro, PHONE_4A_PRO, 137]
  ])('has LEDs exactly where %s has them', (_, { pixels }, ranges, count) => {
    const visible = pixels.flatMap((pixel, index) => (pixel.visible ? [index] : []));
    expect(visible).toEqual(
      ranges.flatMap(([from, to]) => Array.from({ length: to - from + 1 }, (_, i) => from + i))
    );
    expect(visible).toHaveLength(count);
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

describe('painting', () => {
  const paint = (levels: number[], isGhost: boolean) => {
    const image = { data: new Uint8ClampedArray(169 * 4) };
    const context = { createImageData: () => image, putImageData: () => {} };
    paintMatrix(
      { getContext: () => context } as never,
      levels,
      NP4a_Pro,
      isGhost ? [255, 0, 0] : undefined
    );
    return [...image.data].filter((_, i) => i % 4 === 3 && image.data[i] > 0).length;
  };

  it('shows every LED, or only the lit ones when it lies over another picture', () => {
    const one = new Array(169).fill(-1).with(84, 255);
    expect([paint(one, false), paint(one, true), paint([], true)]).toEqual([137, 1, 0]);
  });
});

describe('CSV', () => {
  const [off, half, full] = [0, 128, 255].map((level) => createFrame(NP3).fill(level));

  const toCsv = (frames: Frame[], used = settings, matrix = NP3) =>
    levelsToCsv((i) => applyToneMap(frames[i], createToneMap(used), matrix), frames.length);

  it('has one line per frame with 625 values', () => {
    const lines = toCsv([off, half, full]).split('\r\n');
    expect(lines).toHaveLength(3);
    lines.forEach((line) => expect(line).toMatch(/^(\d+,){625}$/));
  });

  it('scales to 0-4095 and leaves positions without an LED at 0', () => {
    const [line] = toCsv([half]).split('\r\n');
    const values = line.split(',').slice(0, 625).map(Number);
    expect(values[0]).toBe(0);
    expect(values[312]).toBe(Math.round((128 / 255) * 4095));
    expect(values.filter((value) => value > 0)).toHaveLength(489);
  });

  it('exports what the preview shows, including the threshold', () => {
    const frame = createFrame(NP3).map((_, index) => index % 256);
    const strict = { ...settings, threshold: 100, brightness: 10, contrast: 1.2 };
    const preview = applyToneMap(frame, createToneMap(strict), NP3);
    const exported = toCsv([frame], strict).split(',').slice(0, 625).map(Number);
    expect(exported).toEqual(preview.map((level) => Math.round((level / 255) * 4095)));
    expect(exported.some((value) => value > 0 && value < 4095)).toBe(true);
  });

  it('reads the light of a finished ringtone back, but not of another phone', () => {
    const frame = createFrame(NP4a_Pro).map((_, i) => (NP4a_Pro.pixels[i].visible ? i : 0));
    const csv = toCsv([frame, frame], settings, NP4a_Pro);
    expect(csvToFrames(csv, NP4a_Pro)).toEqual([frame, frame]);
    expect(csvToFrames(csv, NP3)).toBeUndefined();
  });
});
