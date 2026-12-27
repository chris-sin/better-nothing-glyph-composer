import { describe, expect, it } from 'vitest';
import { FPS } from '@/lib/consts';
import { createSpectrumAnalyser } from '@/lib/audio_detection/fft';
import {
  BASS,
  BEAT,
  createHitDetector,
  ENERGY,
  MIDS,
  TREBLE
} from '@/lib/audio_detection/hit_detector';
import { createLoudnessMeter } from '@/lib/audio_detection/loudness';
import { createMusicSync } from '@/matrix/sync/music_sync';
import { analyse, tone } from './fixtures/audio';

type Wave = (seconds: number) => number;

const drum =
  (hertz: number, bpm: number): Wave =>
  (t) =>
    tone(hertz, 0.8)(t) * Math.exp(-(t % (60 / bpm)) * 30);

async function detect(follow: number, seconds: number, wave: Wave) {
  const detector = createHitDetector(follow, 0.5);
  const moments = await analyse(seconds, wave);
  const hits = moments.flatMap(({ spectrum }, i) => (detector.next(spectrum) ? [i / FPS] : []));
  return { hits, bpm: detector.beatPeriod && (60 * FPS) / detector.beatPeriod };
}

it('the spectrum measures the amplitude at the right frequency', () => {
  const spectrum = createSpectrumAnalyser(1024)(
    (i) => 0.5 * Math.sin((2 * Math.PI * 32 * i) / 1024)
  );
  expect(spectrum[32]).toBeCloseTo(0.5, 3);
  expect(spectrum[40]).toBeLessThan(0.001);
});

it('the loudness meter hears a rich sound as louder than a pure one of equal energy', () => {
  const measure = createLoudnessMeter(1024, 21.5);
  const pure = new Float32Array(1024).fill(8, 50, 51);
  const rich = new Float32Array(1024).fill(1, 50, 114);
  expect(measure(new Float32Array(1024))).toBe(0);
  expect(measure(rich)).toBeGreaterThan(1.5 * measure(pure));
});

describe('hit detector', () => {
  it.each([70, 90, 120, 150])('finds the beats and the tempo at %i BPM', async (bpm) => {
    const { hits, bpm: found } = await detect(BEAT, 8, drum(60, bpm));
    const beat = 60 / bpm;
    expect(hits.length).toBeGreaterThanOrEqual(Math.floor(8 / beat) - 1);
    for (const hit of hits) {
      const early = Math.min(hit % beat, beat - (hit % beat));
      expect(early).toBeLessThanOrEqual(2.5 / FPS);
    }
    expect(Math.abs(found - bpm)).toBeLessThan(2);
  });

  it('finds beats underneath a loud held tone', async () => {
    const { hits } = await detect(BEAT, 8, (t) => drum(60, 90)(t) / 2 + tone(220, 0.4)(t));
    expect(hits.length).toBeGreaterThanOrEqual(11);
    expect(hits.length).toBeLessThanOrEqual(13);
  });

  it.each([
    ['silence', () => 0],
    ['a steady tone', tone(440, 0.5)],
    ['a steady bass tone', tone(60, 0.5)],
    ['a slow swell', (t: number) => tone(440, 0.4)(t) * (1 + tone(0.25, 1)(t))]
  ])('finds no beats in %s', async (_, wave) => {
    const { hits } = await detect(BEAT, 6, wave);
    // The moments where the sound is cut off may count as a hit.
    expect(hits.filter((hit) => hit > 0.5 && hit < 5.9)).toEqual([]);
  });

  it.each([
    { name: 'bass', follow: BASS, own: 80, other: 9000 },
    { name: 'mids', follow: MIDS, own: 1000, other: 9000 },
    { name: 'treble', follow: TREBLE, own: 9000, other: 80 }
  ])('$name hits come only from that range', async ({ follow, own, other }) => {
    // Swells slowly, because the click at the start of a drum is heard in every range.
    const swell = (t: number) => tone(other, 0.6)(t) * Math.max(0, tone(2, 1)(t)) ** 2;
    const [mine, others] = await Promise.all([
      detect(follow, 4, drum(own, 120)),
      detect(follow, 4, swell)
    ]);
    expect(mine.hits.length).toBeGreaterThanOrEqual(7);
    expect(others.hits.length).toBeLessThanOrEqual(1);
  });

  it('energy hits come from any range', async () => {
    expect((await detect(ENERGY, 4, drum(3000, 120))).hits.length).toBeGreaterThanOrEqual(7);
  });
});

describe('music sync', () => {
  const settings = { react: 1, follow: BEAT, sensitivity: 0.5, fade: 200 };
  const follow = async (wave: Wave, changed = {}) => {
    const sync = createMusicSync({ ...settings, ...changed });
    return (await analyse(4, wave)).map((moment, i) => ({ ...sync(i, moment) }));
  };

  it('reacts to drums as much in a loud song as in a quiet one', async () => {
    const mix = (volume: number) => (t: number) =>
      Math.max(-1, Math.min(1, volume * (drum(60, 120)(t) + tone(700, 0.3)(t))));
    const [quiet, loud] = await Promise.all([follow(mix(0.02)), follow(mix(1.2))]);
    for (const music of [quiet, loud]) {
      expect(music.filter(({ hit }) => hit).length).toBeGreaterThanOrEqual(7);
      expect(music[29].pulse).toBeLessThan(0.3);
      expect(Math.max(...music.map(({ pulse }) => pulse))).toBe(1);
    }
  });

  it('moves in a calm rhythm of its own when it should not react', async () => {
    const music = await follow(() => 0, { react: 0 });
    expect(music.filter(({ hit }) => hit)).toHaveLength(6);
    expect(music.every(({ reacting }) => !reacting)).toBe(true);
  });

  it('stays dark in silence', async () => {
    const music = await follow(() => 0);
    expect(music.every(({ energy, pulse }) => energy === 0 && pulse === 0)).toBe(true);
  });
});
