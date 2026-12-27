import { kMaxBrightness } from '@/lib/consts';
import type { MatrixDeviceId } from '@/lib/devices';
import ffmpegService from '@/lib/ffmpeg_service';
import { encodeGlyphData } from '@/lib/glyph_codec';
import type { Frame, Matrix } from './matrix';

const EXPORT_TIMEOUT_MS = 120_000;

const toExportLevel = (level: number) => Math.round((level / 255) * kMaxBrightness);

/** One line per frame with a value for every pixel, in the layout the Composer app expects. */
export const levelsToCsv = (levelsAt: (frame: number) => number[], frameCount: number): string =>
  Array.from(
    { length: frameCount },
    (_, frame) => `${levelsAt(frame).map(toExportLevel).join(',')},`
  ).join('\r\n');

/** The other way round. Undefined if the light is for a phone with another number of pixels. */
export function csvToFrames(csv: string, matrix: Matrix): Frame[] | undefined {
  const frames = csv
    .trim()
    .split(/\r?\n/)
    .map((line) =>
      Uint8ClampedArray.from(line.replace(/,\s*$/, '').split(','), (value) =>
        Math.round((Number(value) / kMaxBrightness) * 255)
      )
    );
  return frames.every(({ length }) => length === matrix.pixels.length) ? frames : undefined;
}

export async function exportLight(
  audioFile: File,
  csv: string,
  phone: MatrixDeviceId,
  filename: string
): Promise<void> {
  if (!/[1-9]/.test(csv)) {
    throw new Error('Every pixel is off. Lower the threshold in Settings, or draw something.');
  }
  await ffmpegService.load();
  await ffmpegService.saveOutput(audioFile, encodeGlyphData(csv), phone, filename, {
    timeoutMs: EXPORT_TIMEOUT_MS
  });
}
