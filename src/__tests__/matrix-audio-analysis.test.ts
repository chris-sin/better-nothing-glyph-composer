import { describe, expect, it } from 'vitest';
import { analyseAudio } from '@/matrix/lib/audio_analysis';
import { analyse, createAudioBuffer, tone } from './fixtures/audio';

const loudestBand = (bands: Float32Array) => bands.indexOf(Math.max(...bands));

describe('analyseAudio', () => {
  it('returns one moment per 1/60 s', async () => {
    expect(await analyse(2, tone(440, 0.3))).toHaveLength(120);
  });

  it('separates bass, middle and treble', async () => {
    const [bass, middle, treble] = await Promise.all(
      [80, 1000, 9000].map(async (hertz) => (await analyse(0.5, tone(hertz, 0.3)))[15].bands)
    );
    expect(loudestBand(bass)).toBeLessThan(3);
    expect(loudestBand(middle)).toBeGreaterThan(6);
    expect(loudestBand(middle)).toBeLessThan(10);
    expect(loudestBand(treble)).toBeGreaterThan(12);
    expect(Math.max(...bass.subarray(8))).toBeLessThan(0.05);
  });

  it('keeps band levels between silence and 1', async () => {
    const [silent] = await analyse(0.1, () => 0);
    const loud = (await analyse(0.5, tone(1000, 1)))[15];
    expect([...silent.bands]).toEqual(Array(16).fill(0));
    expect(Math.max(...loud.bands)).toBe(1);
  });

  it('measures volume and panning from both channels', async () => {
    const [left, right, both] = await Promise.all([
      analyse(0.5, tone(440, 0.3), () => 0),
      analyse(0.5, () => 0, tone(440, 0.3)),
      analyse(0.5, tone(440, 0.3), tone(440, 0.3))
    ]);
    expect(left[15].left).toBeGreaterThan(0);
    expect(left[15].right).toBe(0);
    expect(right[15].right).toBeCloseTo(left[15].left);
    expect(right[15].level).toBeCloseTo(left[15].level);
    expect(both[15].level).toBeCloseTo(left[15].level * 2);
  });

  it('shows the sound around the moment', async () => {
    const [{ wave }] = (await analyse(0.5, tone(440, 0.3))).slice(15);
    expect(Math.max(...wave)).toBeCloseTo(0.3, 1);
    expect(Math.min(...wave)).toBeCloseTo(-0.3, 1);
  });

  it('stops when the job is cancelled', async () => {
    const controller = new AbortController();
    const result = analyseAudio(createAudioBuffer(1, tone(440, 0.3)), {
      signal: controller.signal,
      report: () => {}
    });
    controller.abort();
    await expect(result).rejects.toThrow(/abort/i);
  });
});
