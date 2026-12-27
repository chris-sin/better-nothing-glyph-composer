import type { AudioAnalysis } from './audio_analysis';
import type { CropCircle } from './crop';
import type { Frame } from './matrix';

interface BaseMedia {
  /** The sound to play and export. */
  audioFile: File;
  /** One frame per 1/60 s. */
  frames: Frame[];
  durationMs: number;
}

interface AudioMedia extends BaseMedia {
  kind: 'audio';
  analysis: AudioAnalysis;
}

export interface VideoMedia extends BaseMedia {
  kind: 'video';
  crop: CropCircle;
}

export type Media = AudioMedia | VideoMedia;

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
