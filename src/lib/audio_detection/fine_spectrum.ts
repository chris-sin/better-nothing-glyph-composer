import { clamp } from '@/lib/math';

/** Fine enough for each pixel to listen to its own narrow slice of the music. */
export const FINE_BINS = 512;
const LOWEST_HZ = 30;
const HIGHEST_HZ = 16_000;
/** Bass, middle and treble each have their own automatic gain, and meet at these frequencies. */
const BAND_LIMITS_HZ = [250, 4000, HIGHEST_HZ];
const BLEND_POINTS = [86.6, 1000, 8000].map(Math.log10);

/** Slightly above 1, so that the loudest moments light up fully. */
const PEAK_LEVEL = 1.1;
const PEAK_KEPT_PER_SECOND = 0.88;
const GAIN_DOWN_SECONDS = 0.12;
const GAIN_UP_SECONDS = 2;
const [MIN_GAIN, MAX_GAIN] = [0.05, 400];
const SILENCE = 2e-4;

const edgeHz = (bin: number) => LOWEST_HZ * (HIGHEST_HZ / LOWEST_HZ) ** (bin / FINE_BINS);

export const binOf = (hertz: number) =>
  clamp(
    Math.floor(
      (Math.log(Math.max(hertz, LOWEST_HZ) / LOWEST_HZ) / Math.log(HIGHEST_HZ / LOWEST_HZ)) *
        FINE_BINS
    ),
    0,
    FINE_BINS - 1
  );

/** Music gets quieter towards the treble, which this makes up for. */
const trebleBoost = (hertz: number) => 1 + (hertz / 10_000) * 4;

export function highest(values: ArrayLike<number>, first: number, last: number): number {
  let result = 0;
  for (let i = first; i <= last; i++) if (values[i] > result) result = values[i];
  return result;
}

/** How a fine bin reads the spectrum: which FFT bins it covers and which gains it mixes. */
function layOutBin(bin: number, binHz: number, fftBins: number) {
  const [low, high] = [edgeHz(bin), edgeHz(bin + 1)];
  const centre = (low + high) / 2;
  const first = clamp(Math.floor(low / binHz), 0, fftBins - 1);
  const position = clamp(centre / binHz, 0, fftBins - 1);
  const before = Math.min(Math.floor(position), fftBins - 2);
  const pitch = Math.log10(centre);
  const [p0, p1, p2] = BLEND_POINTS;
  const upper = pitch < p1 ? 1 : 2;
  const blend = pitch < p1 ? (pitch - p0) / (p1 - p0) : (pitch - p1) / (p2 - p1);
  return {
    first,
    last: clamp(Math.ceil(high / binHz), first, fftBins - 1),
    before,
    mix: position - before,
    boost: trebleBoost(centre),
    upper,
    blend: clamp(blend)
  };
}

/**
 * Turns FFT amplitudes into 512 levels from 30 Hz to 16 kHz in equal musical steps. The gain
 * adapts, so quiet and loud songs both reach about 0-1. Must be fed the frames in order.
 */
export function createFineSpectrum(binHz: number, fftBins: number, secondsPerFrame: number) {
  const layout = Array.from({ length: FINE_BINS }, (_, bin) => layOutBin(bin, binHz, fftBins));
  const bandOfBin = Array.from({ length: fftBins }, (_, bin) =>
    bin * binHz < LOWEST_HZ || bin * binHz > HIGHEST_HZ
      ? -1
      : BAND_LIMITS_HZ.findIndex((limit) => bin * binHz < limit || limit === HIGHEST_HZ)
  );
  const boostOfBin = Array.from({ length: fftBins }, (_, bin) => trebleBoost(bin * binHz));
  const peaks = [0, 0, 0];
  const gains = [1, 1, 1];
  const smoothing = (seconds: number) => 1 - Math.exp(-secondsPerFrame / seconds);
  const [down, up] = [smoothing(GAIN_DOWN_SECONDS), smoothing(GAIN_UP_SECONDS)];
  const peakKept = PEAK_KEPT_PER_SECOND ** secondsPerFrame;
  let hasHeardSound = false;

  const adaptGains = (amplitudes: ArrayLike<number>) => {
    const loudest = [0, 0, 0];
    for (let bin = 0; bin < fftBins; bin++) {
      const band = bandOfBin[bin];
      if (band >= 0) loudest[band] = Math.max(loudest[band], amplitudes[bin] * boostOfBin[bin]);
    }
    const hasSound = loudest.some((level) => level > SILENCE);
    for (let band = 0; band < 3; band++) {
      peaks[band] = Math.max(peaks[band] * peakKept, loudest[band]);
      const wanted = clamp(
        (2 * PEAK_LEVEL) / Math.max(peaks[band], SILENCE * 10),
        MIN_GAIN,
        MAX_GAIN
      );
      if (!hasHeardSound && hasSound) gains[band] = wanted;
      else gains[band] += (wanted - gains[band]) * (wanted < gains[band] ? down : up);
    }
    hasHeardSound ||= hasSound;
  };

  return (amplitudes: ArrayLike<number>): Float32Array => {
    adaptGains(amplitudes);
    return Float32Array.from(layout, ({ first, last, before, mix, boost, upper, blend }) => {
      const between = amplitudes[before] * (1 - mix) + amplitudes[before + 1] * mix;
      const gain = gains[upper - 1] + (gains[upper] - gains[upper - 1]) * blend;
      return (Math.max(highest(amplitudes, first, last), between) * boost * gain) / 2;
    });
  };
}
