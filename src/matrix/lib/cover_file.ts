import ffmpegService from '@/lib/ffmpeg_service';
import { type Cover, COVER_SIZE, createCover, PLACEHOLDER_COVER } from '../draw/cover';
import type { Effect, EffectContent } from '../effects/effect';

const covers = new WeakMap<File, Promise<Cover>>();

/** The picture in an image or in a song's tags, or a placeholder if there is none. */
export function coverOf(file: File): Promise<Cover> {
  const known = covers.get(file);
  if (known) return known;
  const cover = readCover(file).catch(() => PLACEHOLDER_COVER);
  covers.set(file, cover);
  return cover;
}

async function readCover(file: File): Promise<Cover> {
  await ffmpegService.load();
  return ffmpegService.withTempFiles(async (tempFile) => {
    const [input, pixels] = ['input', 'cover.gray'].map(tempFile);
    await ffmpegService.writeFile(input, file);
    const filters = `crop='min(iw,ih)':'min(iw,ih)',scale=${COVER_SIZE}:${COVER_SIZE}:flags=area`;
    await ffmpegService.run([
      ...['-i', input, '-an', '-frames:v', '1', '-vf', filters],
      ...['-pix_fmt', 'gray', '-f', 'rawvideo', pixels]
    ]);
    const levels = await ffmpegService.readFile(pixels);
    return createCover(Float32Array.from(levels, (level) => level / 255));
  });
}

/** What an effect shows besides its shapes. Only effects with album art have to wait for it. */
export const loadContent = async (
  { shows }: Effect,
  text: string,
  coverFile: File | null
): Promise<EffectContent> => ({
  text,
  cover: shows === 'cover' && coverFile ? await coverOf(coverFile) : PLACEHOLDER_COVER
});
