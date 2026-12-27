import { describe, expect, it } from 'vitest';
import { COMMON_PARAMS } from '@/matrix/effects/params';
import { DESIGN, FPS, MATRIX_SIZE, PIXELS } from '@/matrix/lib/matrix';
import { createLook } from '@/matrix/sync/look';
import { createTransitions, TRANSITIONS } from '@/matrix/sync/transition';

const defaults = {
  brightness: COMMON_PARAMS.brightness.initial,
  contrast: COMMON_PARAMS.contrast.initial,
  glow: COMMON_PARAMS.glow.initial
};

describe('look', () => {
  const look = (levels: number[], changes = {}, curve = 1) => {
    const field = Float32Array.from(levels);
    createLook({ ...defaults, ...changes }, curve)(field);
    return [...field];
  };

  it('is punchy by default: a dim background goes dark and bright parts get full light', () => {
    const [background, dim, bright] = look([0.12, 0.3, 0.8]);
    expect(background).toBe(0);
    expect(dim).toBeLessThan(0.2);
    expect(bright).toBe(1);
  });

  it('leaves the drawing alone at half contrast', () => {
    look([0, 0.2, 0.7, 1], { contrast: 0.5 }).forEach((level, i) =>
      expect(level).toBeCloseTo([0, 0.2, 0.7, 1][i])
    );
  });

  it.each([0, 0.3, 0.5, 0.8, 1])('never swaps bright and dim at contrast %d', (contrast) => {
    const ramp = look(
      Array.from({ length: 101 }, (_, i) => i / 100),
      { contrast }
    );
    expect(ramp).toEqual(ramp.toSorted((a, b) => a - b));
    expect([ramp[0], ramp[100]]).toEqual([0, 1]);
  });

  it('only lights the background if asked to', () => {
    expect(look([0], { glow: 0.2 })[0]).toBeCloseTo(0.2);
  });
});

describe('In and out', () => {
  const FRAME_COUNT = 5 * FPS;
  const picture = Float32Array.from(PIXELS, ({ row, col }) => 0.3 + (row + col) / 100);
  const settings = { intro: 0, introTime: 1, outro: 0, outroTime: 1 };
  const play = (changes: Partial<typeof settings>, frames: number[]) => {
    const apply = createTransitions({ ...settings, ...changes }, FRAME_COUNT, DESIGN);
    return frames.map((frame) => {
      const levels = picture.slice();
      apply(levels, frame);
      return levels;
    });
  };
  const all = TRANSITIONS.map(({ name }, index) => ({ name, index })).slice(1);
  const sum = (levels: Float32Array) => levels.reduce((total, level) => total + level, 0);

  it('does nothing without a transition', () => {
    play({}, [0, 30, FRAME_COUNT - 1]).forEach((levels) => expect(levels).toEqual(picture));
  });

  it.each(all)('$name starts and ends dark, and leaves the rest alone', ({ index }) => {
    const spots = [0, FPS, 2 * FPS, FRAME_COUNT - 1 - FPS, FRAME_COUNT - 1];
    const [first, arrived, middle, leaving, last] = play({ intro: index, outro: index }, spots);
    expect(sum(first)).toBe(0);
    for (const levels of [arrived, middle, leaving]) expect(levels).toEqual(picture);
    expect(sum(last)).toBe(0);
  });

  it.each(all)('$name shows a changing part of the picture on the way', ({ index }) => {
    const [early, half, late] = play({ intro: index }, [15, 30, 57]);
    for (const levels of [early, half, late]) {
      expect(levels.every((level) => level >= 0 && level <= 1)).toBe(true);
    }
    expect(sum(late)).toBeGreaterThan(0.6 * sum(picture));
    expect(early).not.toEqual(half);
  });

  it('wipes downwards both when coming and when going', () => {
    const wipe = TRANSITIONS.findIndex(({ name }) => name === 'Wipe');
    const frames = play({ intro: wipe, outro: wipe }, [30, FRAME_COUNT - 31]);
    const halves = frames.map((levels) => {
      const middle = MATRIX_SIZE * 12;
      return [sum(levels.slice(0, middle)), sum(levels.slice(middle + MATRIX_SIZE))];
    });
    expect(halves[0][0]).toBeGreaterThan(5 * halves[0][1]);
    expect(halves[1][1]).toBeGreaterThan(5 * halves[1][0]);
  });
});
