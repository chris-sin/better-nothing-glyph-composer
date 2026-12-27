import ffmpegService from '@/lib/ffmpeg_service';
import { type CropCircle, cropSquare } from './crop';
import { FPS, type Frame, type Matrix } from './matrix';
import type { JobContext } from './media';
import { createSilentWav } from './silent_wav';

const TIMEOUT_MS = 120_000;

export async function processVideo(
  file: File,
  crop: CropCircle,
  matrix: Matrix,
  { signal, report }: JobContext
): Promise<{ frames: Frame[]; audioFile: File }> {
  report(0, 'Getting ready');
  await ffmpegService.load();

  return ffmpegService.withTempFiles(async (tempFile) => {
    const [input, pixels, audio] = ['input', 'pixels.gray', 'audio.wav'].map(tempFile);
    await ffmpegService.writeFile(input, file, signal);

    const { size, left, top } = cropSquare(crop);
    const filters = [
      `crop=${size}:${size}:${left}:${top}`,
      `fps=${FPS}`,
      `scale=${matrix.size}:${matrix.size}:flags=area`
    ];
    await ffmpegService.run(
      ['-i', input, '-vf', filters.join(), '-pix_fmt', 'gray', '-f', 'rawvideo', pixels],
      {
        signal,
        timeoutMs: TIMEOUT_MS,
        onProgress: (fraction) => report(5 + fraction * 75, 'Reading the video')
      }
    );
    const frames = splitFrames(await ffmpegService.readFile(pixels, signal), matrix);
    if (frames.length === 0) throw new Error('The video has no frames');

    report(80, 'Reading its sound');
    return {
      frames,
      audioFile: await extractAudio(input, audio, frames.length / FPS, signal)
    };
  });
}

/** With one byte per pixel, the raw video is simply all frames after each other. */
export const splitFrames = (data: Uint8Array<ArrayBuffer>, { pixels }: Matrix): Frame[] =>
  Array.from({ length: Math.floor(data.length / pixels.length) }, (_, index) =>
    Uint8ClampedArray.from(data.subarray(index * pixels.length, (index + 1) * pixels.length))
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
