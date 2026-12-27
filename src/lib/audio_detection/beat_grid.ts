import { FPS } from '@/lib/consts';
import { createSpectrumAnalyser } from './fft';
import { estimatePeriod } from './tempo_tracker';

/** Length of sound to look at in seconds. Longer would blur the moment a sound starts. */
const kWindow = 0.023;
/** Enough to pin the tempo down, and quick for long songs too. */
const kMaxFrames = 90 * FPS;
/** How far the first estimate may be off, as a share of the time between beats. */
const kSearchRange = 0.03;
const kWholeTempoTolerance = 0.2;

export type BeatGrid = {
  bpm: number;
  /** Time of the first beat in milliseconds. */
  offset: number;
};

/** Upper ends in Hz of the bass, the mids and the treble. */
const kBands = [160, 2000, 16_000];
/** Music often repeats after 1½ or 2 beats too, so tempos related to the first estimate compete. */
const kRelatedTempos = [1, 1.5, 2 / 3, 2, 0.5];
const [kMinBpm, kMaxBpm] = [60, 190];

/** How strongly sounds start in each frame. A kick counts as much as a cymbal does. */
function measureOnsets(samples: Float32Array, sampleRate: number): number[] {
  const size = 2 ** Math.round(Math.log2(kWindow * sampleRate));
  const measure = createSpectrumAnalyser(size);
  const hop = sampleRate / FPS;
  const length = Math.min(kMaxFrames, Math.floor(samples.length / hop));
  const ends = kBands.map((hertz) => Math.min(size / 2, Math.ceil((hertz * size) / sampleRate)));
  let previous = new Float32Array(size / 2);
  return Array.from({ length }, (_, frame) => {
    // Centred on the frame, so that a sound counts when it starts.
    const start = Math.round(frame * hop - size / 2);
    const levels = measure((i) => samples[start + i] ?? 0).map((level) => Math.log1p(100 * level));
    let total = 0;
    let bin = 1;
    for (const end of ends) {
      let rise = 0;
      const count = end - bin;
      for (; bin < end; bin++) rise += Math.max(0, levels[bin] - previous[bin]);
      if (count > 0) total += rise / count;
    }
    previous = levels;
    return total;
  });
}

/**
 * How clearly the beats of a grid stand out. A dense grid may be a little weaker per beat than a
 * sparse one that skips every other drum, so the number of beats counts too.
 */
function scoreGrid(onsets: number[], period: number, offset: number): number {
  let sum = 0;
  let count = 0;
  for (let time = offset; time < onsets.length - 1; time += period) {
    const index = Math.floor(time);
    const part = time - index;
    sum += onsets[index] * (1 - part) + onsets[index + 1] * part;
    count++;
  }
  return count > 0 ? sum / Math.sqrt(count) : 0;
}

/** Finds a steady beat in the music, or returns null if there is none. */
export function detectBeatGrid(samples: Float32Array, sampleRate: number): BeatGrid | null {
  const measured = measureOnsets(samples, sampleRate);
  const mean = measured.reduce((sum, onset) => sum + onset, 0) / measured.length;
  const onsets = measured.map((onset) => onset - mean);
  const estimate = estimatePeriod(onsets);
  if (estimate === 0) return null;

  // An error adds up with every beat, so the steps must be finer for longer music.
  const step = (0.5 * estimate) / onsets.length;
  let best = { score: 0, period: estimate, offset: 0 };
  const tryPeriod = (period: number) => {
    for (let offset = 0; offset < period; offset += 0.5) {
      const score = scoreGrid(onsets, period, offset);
      if (score > best.score) best = { score, period, offset };
    }
  };
  const search = (center: number, range: number, stepSize: number) => {
    const last = center * (1 + range);
    for (let period = center * (1 - range); period <= last; period += stepSize) tryPeriod(period);
  };
  for (const ratio of kRelatedTempos) {
    const period = estimate / ratio;
    const bpm = (60 * FPS) / period;
    if (bpm >= kMinBpm && bpm <= kMaxBpm) search(period, kSearchRange, step);
  }

  // Nearly all music is made at a whole number of beats per minute.
  const bpm = (60 * FPS) / best.period;
  const whole = Math.round(bpm);
  const isWhole = Math.abs(bpm - whole) < kWholeTempoTolerance;
  if (isWhole) {
    best = { ...best, score: 0 };
    tryPeriod((60 * FPS) / whole);
  }
  return {
    bpm: isWhole ? whole : Math.round(bpm * 100) / 100,
    offset: Math.round((best.offset / FPS) * 1000)
  };
}
