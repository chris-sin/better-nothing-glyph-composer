import { createHash } from 'crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type AutoStyleId, kAutoStyles, makeShow } from '@/auto_gen';
import { type AutoInput, finishRows } from '@/auto_gen/generate';
import { PATTERN_SHAPES } from '@/auto_gen/pattern_shapes';
import { blockEnd, createBlock, findPlacementError } from '@/lib/blocks';
import type { GlyphStore } from '@/lib/glyph_model';
import { type EffectParams, initialValues } from '@/lib/params';

const SAMPLE_RATE = 44100;
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => from + i);
const groupsByDevice = {
  NP1: range(0, 4).map((i) => [i]),
  NP1_15: [[0], [1], [2, 3, 4, 5], [6], range(7, 14)],
  NP2: [[0], [1], [2], range(3, 18), [19], [20], [21], [22], [23], [24], range(25, 32)],
  NP2a: [range(0, 23), [24], [25]],
  NP3a: [range(0, 19), range(20, 30), range(31, 35)]
};

function seededRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** Six seconds of kick drum, a swelling tone and short high bursts. */
function song() {
  const noise = seededRandom(7);
  return Float32Array.from({ length: SAMPLE_RATE * 6 }, (_, i) => {
    const t = i / SAMPLE_RATE;
    const kick = Math.sin(2 * Math.PI * 70 * t) * Math.exp(-(t % 0.6) * 14) * 0.6;
    const tone = Math.sin(2 * Math.PI * 440 * t) * 0.15 * (1 + Math.sin(t * 1.3));
    const hat = t > 2 && t % 0.45 < 0.04 ? (noise() - 0.5) * 0.5 : 0;
    return kick + tone + hat;
  });
}

function mockAudio(samples: Float32Array) {
  vi.stubGlobal('fetch', async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }));
  vi.stubGlobal(
    'OfflineAudioContext',
    class {
      decodeAudioData = async () => ({ sampleRate: SAMPLE_RATE, getChannelData: () => samples });
    }
  );
}

const fingerprint = (rows: number[][]) =>
  [
    `${rows.length}x${rows[0].length}`,
    `lit ${rows.flat().filter((v) => v > 0).length}`,
    createHash('sha1').update(JSON.stringify(rows)).digest('hex').slice(0, 12)
  ].join(' ');

const input: Omit<AutoInput, 'ledGroups' | 'values'> = {
  audioUrl: 'blob:song',
  audioDuration: 6000,
  beat: { bpm: 100, offset: 0 },
  random: () => Math.random()
};
const valuesOf = (id: AutoStyleId, changes: EffectParams = {}): EffectParams => ({
  ...initialValues(kAutoStyles[id].params),
  ...changes
});

async function rowsOf(id: AutoStyleId, ledGroups: number[][], changes?: EffectParams) {
  const style = kAutoStyles[id];
  if (!('makeRows' in style)) throw new Error(`${id} does not draw frames`);
  const values = valuesOf(id, changes);
  return finishRows(await style.makeRows({ ...input, ledGroups, values }), values);
}

beforeEach(() => {
  vi.spyOn(Math, 'random').mockImplementation(seededRandom(42));
  mockAudio(song());
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('auto-generated glyphs stay the same', () => {
  for (const name of ['beats', 'smooth', 'frequency', 'pattern'] as const) {
    it.each(Object.entries(groupsByDevice))(`${name} on %s`, async (_, groups) => {
      expect(fingerprint(await rowsOf(name, groups))).toMatchSnapshot();
    });
  }
});

/** Zones that get brighter at each drum must do so on time, also late in the song. */
it.each(Object.entries(groupsByDevice))(
  '%s: patterns stay in time with the drums',
  async (_, groups) => {
    const [seconds, gap] = [60, 0.75];
    mockAudio(
      Float32Array.from({ length: SAMPLE_RATE * seconds }, (_, i) => {
        const t = i / SAMPLE_RATE;
        return Math.sin(2 * Math.PI * 70 * t) * Math.exp(-(t % gap) * 14) * 0.8;
      })
    );
    const light = (await rowsOf('pattern', groups)).map((row) => Math.max(...row));
    const lateDrums = range(60, 78).map((beat) => Math.round(((beat * gap) / 16.666) * 1000));
    const rises = lateDrums.map((frame) => {
      const steps = range(-6, 6).map((shift) => light[frame + shift] - light[frame + shift - 1]);
      return steps.indexOf(Math.max(...steps)) - 6;
    });
    const typical = rises.sort((a, b) => a - b)[Math.floor(rises.length / 2)];
    expect(Math.abs(typical)).toBeLessThanOrEqual(2);
  }
);

describe('pattern shapes', () => {
  it.each(Object.entries(PATTERN_SHAPES))('%s only uses the chosen groups', (_, shape) => {
    for (const groups of [[3], [1, 4], [0, 2, 5, 6, 7]]) {
      for (const intensity of [0, 0.5, 1.7, 3]) {
        for (const step of shape(groups, 2000, intensity)) {
          expect(groups).toContain(step.group);
          expect(step.brightness).toBeGreaterThanOrEqual(0);
        }
      }
    }
  });
});

describe('making a show', () => {
  const groups = groupsByDevice.NP1_15;
  const emptyItems = (): GlyphStore => Object.fromEntries(range(0, 14).map((zone) => [zone, []]));
  const make = (id: AutoStyleId, changes?: EffectParams, options = {}) =>
    makeShow({
      ...input,
      style: kAutoStyles[id],
      values: valuesOf(id, changes),
      ledGroups: groups,
      items: emptyItems(),
      span: [0, 6000],
      ...options
    });
  const flat = (items?: GlyphStore) => Object.values(items ?? {}).flat();
  const startsOf = (items?: GlyphStore) =>
    [...new Set(flat(items).map((block) => block.startTimeMilis))].sort((a, b) => a - b);

  it('puts a block on every drum, one light after the other', async () => {
    const items = await make('rhythm', { atOnce: 1 });
    const starts = startsOf(items);
    // The first drum is at 0, where nothing can rise yet, and the detector needs a moment.
    expect(starts.length).toBeGreaterThanOrEqual(7);
    for (const start of starts) {
      const drum = Math.round(start / 600) * 600;
      expect(Math.abs(start - drum)).toBeLessThanOrEqual(50);
    }
    const lights = starts.map((start) =>
      groups.findIndex(([zone]) => items![zone].some((b) => b.startTimeMilis === start))
    );
    expect(lights).toEqual(starts.map((_, i) => i % groups.length));
    expect(flat(items).every((block) => block.effectId === 3)).toBe(true);
  });

  it('can line the blocks up with the beat exactly', async () => {
    const starts = startsOf(await make('rhythm', { grid: 1 }));
    expect(starts.length).toBeGreaterThan(5);
    expect(starts.every((start) => start % 600 === 0)).toBe(true);
  });

  it.each([
    ['together', { order: 0 }, groups.length],
    ['two back and forth', { order: 2, atOnce: 2 }, 2],
    ['three at random', { order: 3, atOnce: 3 }, 3],
    ['more at once than there are', { order: 1, atOnce: 12 }, groups.length]
  ])('lights them %s', async (_, changes, count) => {
    const items = await make('rhythm', changes);
    for (const start of startsOf(items)) {
      const lit = groups.filter(([zone]) => items![zone].some((b) => b.startTimeMilis === start));
      expect(lit).toHaveLength(count);
    }
  });

  it.each(Object.keys(kAutoStyles) as AutoStyleId[])(
    '%s gives valid blocks for extreme settings, and the same ones again',
    async (id) => {
      const { params } = kAutoStyles[id];
      const extremes = (edge: 'min' | 'max') =>
        Object.fromEntries(
          Object.entries(params)
            // The effects called Chaos are different every time.
            .filter(([name]) => name !== 'effect')
            .map(([name, param]) => [name, param[edge]])
        );
      for (const changes of [{}, extremes('min'), extremes('max')]) {
        const items = await make(id, changes);
        for (const block of flat(items)) {
          const isFrame = block.durationMilis < 20; // Styles that draw frames may light just one.
          if (isFrame) continue;
          expect(findPlacementError(block, items![block.glyphId], 6000)).toBeUndefined();
        }
        const light = (store?: GlyphStore) => flat(store).map((block) => block.effectData);
        expect(light(await make(id, changes))).toEqual(light(items));
      }
    }
  );

  it('leaves the other lights and the rest of the song alone', async () => {
    const long = (zone: number) =>
      createBlock({
        glyphId: zone,
        startTimeMilis: 0,
        durationMilis: 6000,
        startingBrightness: 100
      });
    const items = Object.fromEntries(range(0, 14).map((zone) => [zone, [long(zone)]]));
    const made = await make(
      'rhythm',
      { order: 0 },
      { items, ledGroups: [[1]], span: [2000, 4000] }
    );
    expect(made![0]).toEqual(items[0]);
    const [first, ...rest] = made![1];
    expect([first.startTimeMilis, blockEnd(first)]).toEqual([0, 2000]);
    expect([rest.at(-1)!.startTimeMilis, blockEnd(rest.at(-1)!)]).toEqual([4000, 6000]);
    const added = rest.slice(0, -1);
    expect(added.length).toBeGreaterThan(1);
    expect(added.every((b) => b.startTimeMilis >= 2000 && blockEnd(b) <= 4000)).toBe(true);
    expect(new Set(made![1].map(({ id }) => id)).size).toBe(made![1].length);
  });

  it('removes weak light below the limit', async () => {
    const values = (await rowsOf('smooth', groups, { cutoff: 0.3 })).flat();
    expect(values.some((value) => value > 0)).toBe(true);
    expect(values.every((value) => value === 0 || value >= 0.3 * 4095)).toBe(true);
  });

  it('is undefined without hits, and throws if the audio cannot be read', async () => {
    mockAudio(new Float32Array(100));
    for (const id of ['rhythm', 'beats'] as const) expect(await make(id)).toBeUndefined();
    vi.stubGlobal('fetch', async () => ({ ok: false, statusText: 'Not Found' }));
    await expect(make('beats')).rejects.toThrow('Not Found');
  });
});
