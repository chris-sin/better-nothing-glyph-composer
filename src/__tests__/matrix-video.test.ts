import { describe, expect, it } from 'vitest';
import { changeCrop, type CropCircle, cropSquare, defaultCrop } from '@/matrix/lib/crop';
import { MATRICES } from '@/matrix/lib/matrix';
import { splitFrames } from '@/matrix/lib/process_video';
import { createSilentWav } from '@/matrix/lib/silent_wav';

const crop = (changes: Partial<CropCircle>): CropCircle => ({
  ...defaultCrop(640, 360),
  ...changes
});

describe('cropSquare', () => {
  it('surrounds the circle', () => {
    expect(cropSquare(crop({ x: 300, y: 200, radius: 50 }))).toEqual({
      size: 100,
      left: 250,
      top: 150
    });
  });

  it.each([
    ['at the top left', { x: 0, y: 0, radius: 100 }, { size: 200, left: 0, top: 0 }],
    ['at the bottom right', { x: 640, y: 360, radius: 100 }, { size: 200, left: 440, top: 160 }],
    ['larger than the video', { radius: 540 }, { size: 360, left: 140, top: 0 }]
  ])('stays inside the video when the circle is %s', (_, changes, expected) => {
    expect(cropSquare(crop(changes))).toEqual(expected);
  });
});

it('keeps the circle inside the video while it is dragged and resized', () => {
  const start = defaultCrop(640, 360);
  expect(start).toMatchObject({ x: 320, y: 180, radius: 180 });
  expect(changeCrop(start, { x: -50 })).toMatchObject({ x: 180, y: 180 });
  const small = changeCrop(start, { radius: 50, x: 999 });
  expect(small).toMatchObject({ x: 590, radius: 50 });
  expect(changeCrop(small, { radius: 9999 })).toMatchObject({ x: 460, radius: 180 });
});

it('splits raw video into frames in their original order', () => {
  const frameCount = 10_500;
  const pixels = new Uint8Array(frameCount * 625);
  for (let index = 0; index < frameCount; index++) pixels[index * 625] = index % 251;
  const frames = splitFrames(pixels, MATRICES.NP3);
  expect(frames).toHaveLength(frameCount);
  expect(frames.every((frame, index) => frame[0] === index % 251)).toBe(true);
});

it('creates a valid silent WAV file', async () => {
  const file = createSilentWav(0.5);
  const wav = new DataView(await file.arrayBuffer());
  expect(await file.slice(0, 4).text()).toBe('RIFF');
  expect(wav.getUint32(4, true)).toBe(file.size - 8);
  expect(wav.getUint32(40, true)).toBe(44_100);
  expect(file.size).toBe(44 + 44_100);
});
