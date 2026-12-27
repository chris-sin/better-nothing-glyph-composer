import { beforeAll, describe, expect, it } from 'vitest';
import { COVER_SIZE, createCover, PLACEHOLDER_COVER } from '@/matrix/draw/cover';
import { drawAllFrames, EFFECTS } from '@/matrix/effects';
import { defaultParams, type Effect, startEffect } from '@/matrix/effects/effect';
import { createPreview } from '@/matrix/effects/preview';
import { type AudioAnalysis, analyseAudio } from '@/matrix/lib/audio_analysis';
import {
  CLIP_FPS,
  CLIP_SECONDS,
  createClipRecorder,
  findHighlight
} from '@/matrix/lib/effect_clips';
import { DESIGN, FPS, type Frame, MATRICES, type Matrix, PIXELS } from '@/matrix/lib/matrix';
import { FLASH_RISE, MIN_FLASH_GAP } from '@/matrix/sync/flash_limit';
import { idleJob } from './fixtures/audio';
import goldenFrames from './fixtures/matrix-golden-frames.json';
import { createSong } from './fixtures/song';

const GOLDEN_INDEX = 243;
const content = { text: 'GLYPHIQ', cover: PLACEHOLDER_COVER };
/** The contrast that leaves a picture alone. This app's default is higher. */
const AS_DRAWN = { contrast: 0.5 };
const effectById = (id: string) => EFFECTS.find((effect) => effect.id === id)!;

let song: AudioAnalysis;
beforeAll(async () => {
  song = await analyseAudio(createSong(), idleJob());
});

const start = (effect: Effect, params = {}, changed = {}, matrix: Matrix = DESIGN) =>
  startEffect(
    effect,
    { ...defaultParams(effect), ...params },
    { ...content, ...changed },
    matrix,
    song.length
  );

/** Whether two versions of an effect ever look different during the song. */
function differ(first: ReturnType<typeof start>, second: ReturnType<typeof start>) {
  return song.some((moment) => {
    const other = second(moment);
    return first(moment).some((level, i) => level !== other[i]);
  });
}

const brightnessOf = (frame: Frame) => {
  const { pixels } = frame.length === PIXELS.length ? DESIGN : MATRICES.NP4a_Pro;
  const leds = frame.filter((_, i) => pixels[i].visible);
  return leds.reduce((sum, level) => sum + level, 0) / leds.length / 255;
};

it('gives every effect its own id', () => {
  expect(new Set(EFFECTS.map(({ id }) => id)).size).toBe(EFFECTS.length);
});

describe('every effect', () => {
  it.each(EFFECTS)('$name has defaults within its ranges', ({ params }) => {
    for (const { initial, min, max, step, needs } of Object.values(params)) {
      expect(initial).toBeGreaterThanOrEqual(min);
      expect(initial).toBeLessThanOrEqual(max);
      expect((initial - min) / step).toBeCloseTo(Math.round((initial - min) / step));
      if (needs) expect(params).toHaveProperty(needs);
    }
  });

  /** The golden frames were drawn by Glyphiq, the Android app that these effects come from. */
  it.each(EFFECTS)('$name draws the same picture as in Glyphiq', (effect) => {
    const draw = start(effect, AS_DRAWN);
    const frames = song.slice(0, GOLDEN_INDEX + 1).map(draw);
    const golden = atob(goldenFrames[effect.id as keyof typeof goldenFrames]);
    const different = PIXELS.filter(
      ({ visible }, i) =>
        visible && Math.abs(frames[GOLDEN_INDEX][i] - golden.charCodeAt(i)) > 0.03 * 255
    );
    // Rounding differs a little between the two languages, which can move the edge of a shape.
    expect(different.length).toBeLessThanOrEqual(5);
  });

  const onEveryPhone = Object.entries(MATRICES).flatMap(([phone, matrix]) =>
    EFFECTS.map((effect) => ({ phone, matrix, effect, name: effect.name }))
  );
  it.each(onEveryPhone)('$name lights up $phone without flashing', ({ effect, matrix }) => {
    const brightness = song.map(start(effect, {}, {}, matrix)).map(brightnessOf);
    expect(Math.max(...brightness)).toBeGreaterThan(0.02);
    const flashes = brightness.flatMap((level, i) => {
      const before = Math.min(...brightness.slice(Math.max(0, i - 3), i));
      return level - before > FLASH_RISE ? [i] : [];
    });
    // Frames right after each other belong to the same flash.
    const starts = flashes.filter((frame, i) => frame - (flashes[i - 1] ?? -Infinity) > 3);
    starts.slice(1).forEach((frame, i) => {
      expect(frame - starts[i]).toBeGreaterThanOrEqual(MIN_FLASH_GAP);
    });
  });

  // Fonts need a canvas, which only the browser tests have.
  const settings = EFFECTS.flatMap((effect) =>
    Object.entries(effect.params)
      .filter(([name]) => name !== 'font')
      .map(([name, param]) => ({ id: effect.id, effect, name, param }))
  );
  it.each(settings)('$id: $name changes the picture', ({ effect, name, param }) => {
    const { min, max, needs } = param;
    const others = needs ? { [needs as string]: 1 } : {};
    const [lowest, highest] = [min, max].map((value) =>
      start(effect, { ...others, [name]: value })
    );
    expect(differ(lowest, highest)).toBe(true);
  });
});

describe('content', () => {
  const showing = (kind: string) => EFFECTS.filter(({ shows }) => shows === kind);

  it.each(showing('text'))('$name shows the text, or nothing without one', (effect) => {
    expect(differ(start(effect), start(effect, {}, { text: 'OTHER' }))).toBe(true);
    const empty = start(effect, {}, { text: ' ' });
    expect(song.slice(0, 60).every((moment) => brightnessOf(empty(moment)) === 0)).toBe(true);
  });

  it.each(showing('cover'))('$name shows the chosen picture', (effect) => {
    const cover = createCover(new Float32Array(COVER_SIZE ** 2).fill(1).fill(0, 1000));
    expect(differ(start(effect), start(effect, {}, { cover }))).toBe(true);
  });
});

describe('drawing', () => {
  const effect = effectById('radar');
  const params = defaultParams(effect);

  it('draws one frame per moment, the same every time', async () => {
    const [first, second] = await Promise.all(
      [1, 2].map(() => drawAllFrames(effect, params, content, song, DESIGN, idleJob()))
    );
    expect(first).toHaveLength(song.length);
    expect(first).toEqual(second);
  });

  it('previews the exported frames, also when some are skipped or repeated', async () => {
    const frames = await drawAllFrames(effect, params, content, song, DESIGN, idleJob());
    const preview = createPreview(effect, params, content, song, DESIGN);
    for (const index of [0, 1, 1, 4, 40]) expect(preview(index)).toEqual(frames[index]);
  });

  it('previews a picture right after a jump', () => {
    const preview = createPreview(effect, params, content, song, DESIGN);
    for (const index of [5 * FPS, FPS, 0]) {
      expect(brightnessOf(preview(index))).toBeGreaterThan(0);
    }
  });
});

describe('recorded clips', () => {
  const effect = effectById('radar');
  const params = defaultParams(effect);
  const { signal } = new AbortController();

  it('start at the loudest part', () => {
    const levels = [1, 0, 0, 5, 6, 0, 1];
    const analysis = levels.map((level) => ({ ...song[0], level }));
    expect(findHighlight(analysis, 2)).toBe(3);
    expect(findHighlight(analysis, 100)).toBe(0);
  });

  it('are short loops that are only drawn again when something changed', async () => {
    const record = createClipRecorder(song, DESIGN);
    const first = await record(effect, params, content, signal);
    expect(first).toHaveLength(CLIP_SECONDS * CLIP_FPS);
    expect(Math.max(...first.map(brightnessOf))).toBeGreaterThan(0);
    expect(await record(effect, { ...params }, content, signal)).toBe(first);
    expect(await record(effect, { ...params, brightness: 0.5 }, content, signal)).not.toBe(first);
  });

  it('can be cancelled without stopping the ones after it', async () => {
    const record = createClipRecorder(song, DESIGN);
    const cancelled = new AbortController();
    const first = record(effect, params, content, cancelled.signal);
    const second = record(effect, params, content, signal);
    cancelled.abort();
    await expect(first).rejects.toThrow();
    expect(await second).toHaveLength(CLIP_SECONDS * CLIP_FPS);
  });
});
