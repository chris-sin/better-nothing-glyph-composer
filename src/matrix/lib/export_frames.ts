import { kMaxBrightness } from '@/lib/consts';
import { encodeGlyphData } from '@/lib/glyph_codec';
import ffmpegService from '@/lib/ffmpeg_service';
import { applyToneMap, createToneMap, type DisplaySettings } from './display_settings';
import type { Frame } from './matrix';
import { type Media, wait } from './media';

const EXPORT_TIMEOUT_MS = 120_000;

/** One line per frame with 625 brightness values, in the layout the Composer app expects. */
export function framesToCsv(frames: Frame[], settings: DisplaySettings): string {
  const toneMap = createToneMap(settings).map((level) =>
    Math.round((level / 255) * kMaxBrightness)
  );
  return frames.map((frame) => `${applyToneMap(frame, toneMap).join(',')},`).join('\r\n');
}

export async function exportFrames(
  { audioFile, frames }: Media,
  settings: DisplaySettings,
  filename: string,
  signal: AbortSignal
): Promise<void> {
  await wait(0, signal);
  const csv = framesToCsv(frames, settings);
  if (!/[1-9]/.test(csv)) {
    throw new Error('every pixel is off with these settings. Try lowering the threshold.');
  }
  const glyphData = encodeGlyphData(csv);

  await ffmpegService.load();
  signal.throwIfAborted();
  await ffmpegService.saveOutput(audioFile, glyphData, 'NP3', filename, {
    signal,
    timeoutMs: EXPORT_TIMEOUT_MS
  });
}
