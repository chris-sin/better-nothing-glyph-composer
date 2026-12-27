import { FPS } from '@/lib/consts';
import { binOf, FINE_BINS, highest } from './fine_spectrum';
import { createTempoTracker } from './tempo_tracker';

/** What an effect can follow, with its range and the shortest time between two hits. */
export const FOLLOW_OPTIONS = [
  { label: 'Beat', lowHz: 30, highHz: 160, minGapSeconds: 0.22 },
  { label: 'Bass', lowHz: 30, highHz: 250, minGapSeconds: 0.2 },
  { label: 'Energy', lowHz: 30, highHz: 16_000, minGapSeconds: 0.16 },
  { label: 'Mids', lowHz: 250, highHz: 4000, minGapSeconds: 0.12 },
  { label: 'Treble', lowHz: 4000, highHz: 16_000, minGapSeconds: 0.09 }
] as const;
export const [BEAT, BASS, ENERGY, MIDS, TREBLE] = [0, 1, 2, 3, 4];

/** Makes a rise in a quiet sound count nearly as much as one in a loud sound. */
const COMPRESSION = 20;
/** The beat is mostly the kick drum, with a little of the snare. */
const SNARE_WEIGHT = 0.4;
/** The rise that counts as a hit adapts to about the last second of music. */
const ADAPTATION = 1 - Math.exp(-1 / (0.9 * FPS));
const STRONGEST_KEPT = 0.5 ** (1 / FPS);
const MIN_RISE = 0.02;
const AUDIBLE = 0.05;
/** Part of a beat that a hit may be early or late. */
const BEAT_TOLERANCE = 0.2;
/** Away from the beat only sounds this close to the strongest one count. */
const OFF_BEAT_STRENGTH = 0.9;

type Bins = readonly [first: number, last: number];
export const binsBetween = (lowHz: number, highHz: number): Bins => [binOf(lowHz), binOf(highHz)];
const BEAT_BINS = binsBetween(FOLLOW_OPTIONS[BEAT].lowHz, FOLLOW_OPTIONS[BEAT].highHz);
const SNARE_BINS = binsBetween(160, 2500);

/**
 * Finds drum hits and other starting sounds: moments when the followed range suddenly rises by
 * more than usual. Once the tempo is known, sounds on the beat count more easily than others.
 */
export function createHitDetector(follow: number, sensitivity: number) {
  const { lowHz, highHz, minGapSeconds } = FOLLOW_OPTIONS[follow];
  const bins = binsBetween(lowHz, highHz);
  const minGap = Math.floor(minGapSeconds * FPS);
  const deviations = 2.6 - 2 * sensitivity;
  const minStrength = 0.8 - 0.6 * sensitivity;
  const followsRhythm = follow === BEAT || follow === BASS;

  let levels = new Float32Array(FINE_BINS);
  let previous = new Float32Array(FINE_BINS);
  let isFirst = true;
  let mean = 0;
  let deviation = 0;
  let strongest = 0;
  let sinceHit = Infinity;
  const tempo = createTempoTracker();

  const riseIn = ([first, last]: Bins) => {
    let sum = 0;
    for (let i = first; i <= last; i++) sum += Math.max(0, levels[i] - previous[i]);
    return sum / (last - first + 1);
  };

  const isStrongEnough = (rise: number) => {
    const beats = sinceHit / tempo.period;
    if (!followsRhythm || tempo.period === 0 || beats >= 4) return rise >= minStrength * strongest;
    const isOnBeat = Math.abs(beats - Math.round(beats)) <= BEAT_TOLERANCE;
    return rise >= strongest * (isOnBeat ? minStrength * 0.6 : OFF_BEAT_STRENGTH);
  };

  return {
    /** Frames per beat, or 0 if there is no steady beat. */
    get beatPeriod() {
      return tempo.period;
    },
    /** Returns whether there is a hit in the next frame. */
    next(spectrum: Float32Array): boolean {
      sinceHit++;
      [levels, previous] = [previous, levels];
      for (let i = 0; i < FINE_BINS; i++) levels[i] = Math.log(1 + COMPRESSION * spectrum[i]);
      if (isFirst) {
        isFirst = false;
        tempo.push(0);
        return false;
      }

      const beatRise = riseIn(BEAT_BINS) + SNARE_WEIGHT * riseIn(SNARE_BINS);
      const rise = follow === BEAT ? beatRise : riseIn(bins);
      const threshold = mean + deviations * deviation + MIN_RISE;
      // Limited, so that the first loud sound after a quiet part does not hide the next ones.
      const limited = Math.min(rise, Math.max(threshold * 3, strongest * 2));
      strongest = Math.max(strongest * STRONGEST_KEPT, limited);

      const isHit =
        rise > threshold &&
        sinceHit >= minGap &&
        highest(spectrum, ...bins) > AUDIBLE &&
        isStrongEnough(rise);
      deviation += (Math.abs(rise - mean) - deviation) * ADAPTATION;
      mean += (rise - mean) * ADAPTATION;
      tempo.push(follow === BASS ? rise : beatRise);
      if (isHit) sinceHit = 0;
      return isHit;
    }
  };
}
