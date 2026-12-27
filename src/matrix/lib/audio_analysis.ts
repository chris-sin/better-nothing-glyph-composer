import { clamp } from '../draw/math';
import { createFineSpectrum, highest } from '@/lib/audio_detection/fine_spectrum';
import { createSpectrumAnalyser } from '@/lib/audio_detection/fft';
import { FPS } from './matrix';
import { type JobContext, wait } from './media';

export const BAND_COUNT = 16;
const FFT_SIZE = 2048;
const LOWEST_HZ = 40;
const HIGHEST_HZ = 16_000;
/** Each band runs from 0 at this far below its loud level to 1 at that level. */
const RANGE_DB = 48;
const SILENCE_DB = -90;
/** Part of the song in which a band stays below its loud level. */
const LOUD_PERCENTILE = 0.98;

/** Volume is averaged over this long before and after each frame. */
const VOLUME_WINDOW_SECONDS = 0.02;
export const WAVE_SIZE = 64;
export const WAVE_SECONDS = 0.0213;
const FRAMES_PER_BATCH = 200;

/** What the sound does during one frame. */
export interface AudioMoment {
  /** Average sample size, 0-1. */
  level: number;
  left: number;
  right: number;
  /** Level per frequency band (0-1), relative to how loud that band gets in this song. */
  bands: Float32Array;
  /** 512 finer levels of about 0-1; see `createFineSpectrum`. */
  spectrum: Float32Array;
  /** The sound itself around this moment. */
  wave: Float32Array;
}

export type AudioAnalysis = AudioMoment[];

export async function decodeAudio(file: File): Promise<AudioBuffer> {
  const context = new AudioContext();
  try {
    return await context.decodeAudioData(await file.arrayBuffer());
  } finally {
    void context.close();
  }
}

/** Measures every frame up front, so that switching effects only has to redraw. */
export async function analyseAudio(
  buffer: AudioBuffer,
  { signal, report }: JobContext
): Promise<AudioAnalysis> {
  const { sampleRate } = buffer;
  const left = buffer.getChannelData(0);
  const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left;
  const mono = left === right ? left : left.map((sample, i) => (sample + right[i]) / 2);
  const volumeWindow = Math.floor(sampleRate * VOLUME_WINDOW_SECONDS);
  const waveStep = (sampleRate * WAVE_SECONDS) / WAVE_SIZE;
  const frameCount = Math.floor(buffer.duration * FPS);

  const measureSpectrum = createSpectrumAnalyser(FFT_SIZE);
  const measureFineSpectrum = createFineSpectrum(sampleRate / FFT_SIZE, FFT_SIZE / 2, 1 / FPS);
  const bandBins = bandLayout(sampleRate);

  const moments: AudioAnalysis = [];
  for (let index = 0; index < frameCount; index++) {
    if (index % FRAMES_PER_BATCH === 0) {
      report((index / frameCount) * 100, 'Analysing audio...');
      await wait(0, signal);
    }
    const centre = Math.floor((index / FPS) * sampleRate);
    const [level, leftLevel, rightLevel] = [mono, left, right].map((samples) =>
      averageLevel(samples, centre - volumeWindow, centre + volumeWindow)
    );
    const amplitudes = measureSpectrum((offset) => mono[centre - FFT_SIZE / 2 + offset] ?? 0);
    moments.push({
      level,
      left: leftLevel,
      right: rightLevel,
      // In decibels for now, because the loud level is only known at the end.
      bands: Float32Array.from(bandBins, ([first, last]) =>
        toDecibels(highest(amplitudes, first, last))
      ),
      spectrum: measureFineSpectrum(amplitudes),
      wave: Float32Array.from(
        { length: WAVE_SIZE },
        (_, i) => mono[Math.trunc(centre + (i - WAVE_SIZE / 2) * waveStep)] ?? 0
      )
    });
  }
  normaliseBands(moments);
  return moments;
}

const toDecibels = (amplitude: number) => 20 * Math.log10(amplitude + 1e-9);

/** Measures every band against its own loud level, so that quiet treble moves as well. */
function normaliseBands(moments: AudioAnalysis): void {
  for (let band = 0; band < BAND_COUNT; band++) {
    const sorted = Float32Array.from(moments, ({ bands }) => bands[band]).sort();
    const loud = sorted[Math.floor((sorted.length - 1) * LOUD_PERCENTILE)];
    const floor = Math.max(loud - RANGE_DB, SILENCE_DB);
    for (const { bands } of moments) {
      bands[band] =
        loud < SILENCE_DB ? 0 : clamp((bands[band] - floor) / Math.max(loud - floor, 6));
    }
  }
}

function averageLevel(samples: Float32Array, from: number, to: number): number {
  const start = Math.max(0, from);
  const end = Math.min(samples.length, to);
  let sum = 0;
  for (let i = start; i < end; i++) sum += Math.abs(samples[i]);
  return end > start ? sum / (end - start) : 0;
}

/** First and last FFT bin of each band, in equal musical steps from bass to treble. */
function bandLayout(sampleRate: number): [first: number, last: number][] {
  const half = FFT_SIZE / 2;
  const edge = (band: number) =>
    Math.floor(
      (LOWEST_HZ * (HIGHEST_HZ / LOWEST_HZ) ** (band / BAND_COUNT) * FFT_SIZE) / sampleRate
    );
  return Array.from({ length: BAND_COUNT }, (_, band) => {
    const first = clamp(edge(band), 1, half - 1);
    return [first, clamp(edge(band + 1), first + 1, half) - 1];
  });
}
