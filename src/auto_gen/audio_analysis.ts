import { FPS, kTimeStepMilis } from '@/lib/consts';
import { createSpectrumAnalyser, hannWindow } from '@/lib/audio_detection/fft';
import { createFineSpectrum } from '@/lib/audio_detection/fine_spectrum';
import { createHitDetector } from '@/lib/audio_detection/hit_detector';
import { createLoudnessMeter } from '@/lib/audio_detection/loudness';

const SAMPLE_RATE = 44100;
const BUFFER_SIZE = 2048;
/** The generators were tuned on amplitudes that grow with the buffer size. */
const SPECTRUM_SCALE = BUFFER_SIZE / 4;

export type FrequencyRange = { min: number; max: number };

export type AudioFrame = {
  rms: number;
  loudness: number;
  /** Energy in each requested frequency range, in the order requested. */
  energies: number[];
  /** Whether each followed sound has a hit, in the order requested. */
  hits: boolean[];
};

type Listen = {
  ranges?: FrequencyRange[];
  /** Sounds to find the hits of: indexes into `FOLLOW_OPTIONS`. */
  follow?: number[];
  sensitivity?: number;
};

export type AudioAnalysis = { frames: AudioFrame[] };

/** Measures the audio once per glyph time step. */
export async function analyzeAudio(
  audioUrl: string,
  { ranges = [], follow = [], sensitivity = 0.5 }: Listen
): Promise<AudioAnalysis> {
  const { samples, sampleRate } = await decodeAudio(audioUrl);
  const hertzPerBin = sampleRate / BUFFER_SIZE;
  const samplesPerFrame = (kTimeStepMilis / 1000) * sampleRate;
  const window = hannWindow(BUFFER_SIZE);
  const measureSpectrum = createSpectrumAnalyser(BUFFER_SIZE);
  const measureFineSpectrum = createFineSpectrum(hertzPerBin, BUFFER_SIZE / 2, 1 / FPS);
  const measureLoudness = createLoudnessMeter(BUFFER_SIZE / 2, hertzPerBin);
  const detectors = follow.map((sound) => createHitDetector(sound, sensitivity));

  const measureFrame = (_: unknown, index: number): AudioFrame => {
    // Looks ahead, so that the slow parts of a sound light up as early as its first hit.
    const start = Math.floor(index * samplesPerFrame);
    const sampleAt = (offset: number) => samples[start + offset] ?? 0;
    const amplitudes = measureSpectrum(sampleAt);
    const fineSpectrum = measureFineSpectrum(amplitudes);
    const spectrum = amplitudes.map((amplitude) => amplitude * SPECTRUM_SCALE);
    const power = window.reduce((sum, weight, i) => sum + (sampleAt(i) * weight) ** 2, 0);
    return {
      rms: Math.sqrt(power / BUFFER_SIZE),
      loudness: measureLoudness(spectrum),
      energies: ranges.map((range) => bandEnergy(spectrum, range, hertzPerBin)),
      hits: detectors.map((detector) => detector.next(fineSpectrum))
    };
  };
  const length = Math.floor(samples.length / samplesPerFrame);
  return { frames: Array.from({ length }, measureFrame) };
}

/** Splits a frequency range into equal, adjacent parts. */
export function splitRange({ min, max }: FrequencyRange, parts: number): FrequencyRange[] {
  return Array.from({ length: parts }, (_, i) => ({
    min: min + (i * (max - min)) / parts,
    max: min + ((i + 1) * (max - min)) / parts
  }));
}

async function decodeAudio(audioUrl: string) {
  const response = await fetch(audioUrl);
  if (!response.ok) throw new Error(`Failed to fetch audio file: ${response.statusText}`);
  // Only used to decode, so its own length doesn't matter.
  const context = new OfflineAudioContext(1, 1, SAMPLE_RATE);
  const buffer = await context.decodeAudioData(await response.arrayBuffer());
  return { samples: buffer.getChannelData(0), sampleRate: buffer.sampleRate };
}

function bandEnergy(spectrum: Float32Array, { min, max }: FrequencyRange, hertzPerBin: number) {
  const endBin = Math.ceil(max / hertzPerBin);
  let energy = 0;
  for (let i = Math.floor(min / hertzPerBin); i <= endBin && i < spectrum.length; i++) {
    energy += spectrum[i] ** 2;
  }
  return Math.sqrt(energy);
}
