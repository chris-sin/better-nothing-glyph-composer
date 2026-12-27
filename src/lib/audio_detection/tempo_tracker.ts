import { clamp } from '@/lib/math';
import { FPS } from '@/lib/consts';

const MEMORY_FRAMES = 6 * FPS;
const MIN_FRAMES = 3 * FPS;
const ESTIMATE_EVERY = FPS / 2;
/** 180 and 50 beats per minute, in frames per beat. */
const [SHORTEST, LONGEST] = [20, 72];
/** Share of the onsets that must repeat for the music to count as having a beat. */
const MIN_CONFIDENCE = 0.2;

/** Most music is near 120 beats per minute, so tempos far from it need better evidence. */
const likelihood = (framesPerBeat: number) => {
  const octaves = Math.log2((60 * FPS) / framesPerBeat / 120);
  return Math.exp((-0.5 * octaves * octaves) / 0.81);
};

/**
 * Estimates the time between beats from how strongly sounds start in each frame, by looking for
 * the delay at which the last six seconds best match themselves.
 */
export function createTempoTracker() {
  const onsets: number[] = [];
  let sinceEstimate = 0;
  const tracker = {
    /** Frames per beat, or 0 if there is no steady beat. */
    period: 0,
    push(onset: number) {
      onsets.push(onset);
      if (onsets.length > MEMORY_FRAMES) onsets.shift();
      if (++sinceEstimate < ESTIMATE_EVERY || onsets.length < MIN_FRAMES) return;
      sinceEstimate = 0;
      tracker.period = estimatePeriod(onsets);
    }
  };
  return tracker;
}

export function estimatePeriod(onsets: number[]): number {
  const mean = onsets.reduce((sum, onset) => sum + onset, 0) / onsets.length;
  const strengths = onsets.map((onset) => Math.max(0, onset - mean));
  const similarity = (delay: number) => {
    let sum = 0;
    for (let i = delay; i < strengths.length; i++) sum += strengths[i] * strengths[i - delay];
    return sum / (strengths.length - delay);
  };

  const energy = similarity(0);
  if (energy * strengths.length <= 1e-9) return 0;
  let best = 0;
  let bestScore = 0;
  for (let delay = SHORTEST; delay <= LONGEST; delay++) {
    const score = similarity(delay) * likelihood(delay);
    if (score > bestScore) [best, bestScore] = [delay, score];
  }
  if (best === 0 || similarity(best) / energy < MIN_CONFIDENCE) return 0;

  // The real peak lies between frames: fit a parabola through its neighbours.
  const [before, peak, after] = [-1, 0, 1].map((offset) => similarity(best + offset));
  const curvature = before - 2 * peak + after;
  return best + (curvature < 0 ? clamp((0.5 * (before - after)) / curvature, -0.5, 0.5) : 0);
}
