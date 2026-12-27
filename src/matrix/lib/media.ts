import { decodeAudio, getPeaks } from '@/lib/audio';
import ffmpegService from '@/lib/ffmpeg_service';
import { decodeGlyphs } from '@/lib/glyph_codec';
import { type AudioAnalysis, analyseAudio } from './audio_analysis';
import type { CropCircle } from './crop';
import { csvToFrames } from './export_frames';
import { FPS, type Frame, type Matrix } from './matrix';

const PEAK_COUNT = 320;

/** The song that plays, and the light that came with it, if any. */
export interface Media {
  kind: 'audio' | 'video';
  name: string;
  /** What the user opened: may hold a cover, or the video to read again for another phone. */
  source: File;
  /** The sound to play and export. */
  audioFile: File;
  analysis: AudioAnalysis;
  /** Loudness over time, for the waveform. */
  peaks: number[];
  /** Frames of the video, or of a ringtone that already has light. */
  frames?: Frame[];
  /** The matrix that `frames` are for. */
  matrix?: Matrix;
  crop?: CropCircle;
  /** Stands in until there is a song, and can't be exported. */
  isDemo?: boolean;
}

/** How a long job reports to the UI and learns that it is no longer wanted. */
export interface JobContext {
  signal: AbortSignal;
  report: (percent: number, label: string) => void;
}

/** Pauses the job, which also lets the browser paint. Throws if the job was cancelled meanwhile. */
export async function wait(milliseconds: number, signal: AbortSignal): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, milliseconds));
  signal.throwIfAborted();
}

/** Measures the sound. `known` saves decoding it again. */
export async function readSound(audioFile: File, job: JobContext, known?: AudioBuffer) {
  const buffer = known ?? (await decodeAudio(audioFile));
  const analysis = await analyseAudio(buffer, job);
  if (analysis.length === 0) throw new Error('The audio is shorter than one frame');
  return { audioFile, analysis, peaks: getPeaks(buffer, PEAK_COUNT) };
}

/** The light inside a finished ringtone, from `start` seconds on. */
export async function readLight(
  file: File,
  start: number,
  matrix: Matrix
): Promise<Frame[] | undefined> {
  if (!/\.(ogg|opus)$/i.test(file.name) && !/ogg|opus/.test(file.type)) return;
  await ffmpegService.load();
  const csv = decodeGlyphs((await ffmpegService.getGlyphData(file)) ?? []);
  if (csv) return csvToFrames(csv, matrix)?.slice(Math.round(start * FPS));
}
