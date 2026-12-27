import ffmpegService from '@/lib/ffmpeg_service';
import { type CropCircle, cropSquare } from './crop';
import { FPS, type Frame, MATRIX_SIZE, PIXEL_COUNT } from './matrix';
import type { JobContext, VideoMedia } from './media';
import { createSilentWav } from './silent_wav';

const TIMEOUT_MS = 120_000;

export async function processVideo(
  file: File,
  crop: CropCircle,
  { signal, report }: JobContext
): Promise<VideoMedia> {
  report(0, 'Preparing...');
  await ffmpegService.load();

  return ffmpegService.withTempFiles(async (tempFile) => {
    const [input, pixels, audio] = ['input', 'pixels.gray', 'audio.wav'].map(tempFile);
    await ffmpegService.writeFile(input, file, signal);

    const { size, left, top } = cropSquare(crop);
    const filters = [
      `crop=${size}:${size}:${left}:${top}`,
      `fps=${FPS}`,
      `scale=${MATRIX_SIZE}:${MATRIX_SIZE}:flags=area`
    ];
    await ffmpegService.run(
      ['-i', input, '-vf', filters.join(), '-pix_fmt', 'gray', '-f', 'rawvideo', pixels],
      {
        signal,
        timeoutMs: TIMEOUT_MS,
        onProgress: (fraction) => report(5 + fraction * 75, 'Extracting frames...')
      }
    );
    const frames = splitFrames(await ffmpegService.readFile(pixels, signal));
    if (frames.length === 0) throw new Error('The video has no frames');

    report(80, 'Processing audio...');
    return {
      kind: 'video',
      crop,
      frames,
      durationMs: (frames.length / FPS) * 1000,
      audioFile: await extractAudio(input, audio, frames.length / FPS, signal)
    };
  });
}

/** With one byte per pixel, the raw video is simply all frames after each other. */
export const splitFrames = (pixels: Uint8Array<ArrayBuffer>): Frame[] =>
  Array.from({ length: Math.floor(pixels.length / PIXEL_COUNT) }, (_, index) =>
    Uint8ClampedArray.from(pixels.subarray(index * PIXEL_COUNT, (index + 1) * PIXEL_COUNT))
  );

async function extractAudio(input: string, output: string, seconds: number, signal: AbortSignal) {
  try {
    await ffmpegService.run(
      ['-i', input, '-vn', '-acodec', 'pcm_s16le', '-ar', '44100', '-ac', '2', output],
      { signal, timeoutMs: TIMEOUT_MS }
    );
    return new File([await ffmpegService.readFile(output, signal)], 'audio.wav', {
      type: 'audio/wav'
    });
  } catch (error) {
    signal.throwIfAborted();
    console.warn('Using silence, because the video has no readable sound:', error);
    return createSilentWav(seconds);
  }
}
