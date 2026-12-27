import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import fileDownload from 'js-file-download';
import { type DeviceId, getDevice, kAlbum } from '@/lib/devices';
import { session } from '@/lib/session';
import { getDateTime } from '@/lib/time';

// Fetched at runtime because the hosting does not accept a file this large (32 MB).
const CORE_URL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';
const DEFAULT_FILENAME = 'glyph_tone';

/** Returns a path for a temporary file. The file is deleted when the work is done. */
type TempFile = (name: string) => string;

interface RunOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Receives values from 0 to 1. */
  onProgress?: (fraction: number) => void;
}

class FFmpegService {
  private ffmpeg = new FFmpeg();
  private loading?: Promise<void>;
  private savePercentage = 0;
  private logs: string[] = [];
  private jobCount = 0;

  constructor() {
    this.ffmpeg.on('progress', ({ progress }) => {
      const percentage = Math.round(progress * 100);
      this.savePercentage = percentage >= 100 ? 0 : percentage;
    });
    this.ffmpeg.on('log', ({ message }) => this.logs.push(message));
  }

  /** Safe to call repeatedly: the core is fetched once, and again only after a failure. */
  load(): Promise<void> {
    this.loading ??= this.fetchCore().catch((error) => {
      this.loading = undefined;
      throw error;
    });
    return this.loading;
  }

  private async fetchCore(): Promise<void> {
    await this.ffmpeg.load({
      coreURL: await toBlobURL(`${CORE_URL}/ffmpeg-core.js`, `text/javascript`),
      wasmURL: await toBlobURL(`${CORE_URL}/ffmpeg-core.wasm`, `application/wasm`)
    });
  }

  /** Runs `work` and then deletes every temporary file it asked for, even if it failed. */
  async withTempFiles<T>(work: (tempFile: TempFile) => Promise<T>): Promise<T> {
    const job = ++this.jobCount;
    const paths = new Set<string>();
    try {
      return await work((name) => {
        const path = `job${job}_${name}`;
        paths.add(path);
        return path;
      });
    } finally {
      // Deleting fails for files that were never written, which is fine.
      await Promise.allSettled([...paths].map((path) => this.ffmpeg.deleteFile(path)));
    }
  }

  async writeFile(path: string, file: File, signal?: AbortSignal): Promise<void> {
    const data = await fetchFile(file);
    if (data.byteLength === 0) throw new Error(`${file.name} is empty`);
    await this.ffmpeg.writeFile(path, data, { signal });
  }

  async readFile(path: string, signal?: AbortSignal): Promise<Uint8Array<ArrayBuffer>> {
    const data = (await this.ffmpeg.readFile(path, 'binary', {
      signal
    })) as Uint8Array<ArrayBuffer>;
    if (data.byteLength === 0) throw new Error('FFmpeg produced an empty file');
    return data;
  }

  /** Runs FFmpeg and rejects if it reports an error or takes longer than `timeoutMs`. */
  async run(args: string[], { timeoutMs, signal, onProgress }: RunOptions = {}): Promise<void> {
    this.logs = [];
    const handleProgress = ({ progress }: { progress: number }) =>
      onProgress?.(Math.max(0, Math.min(1, progress)));
    this.ffmpeg.on('progress', handleProgress);
    try {
      const exitCode = await this.ffmpeg.exec(args, timeoutMs, { signal });
      if (exitCode !== 0) {
        console.error('FFmpeg log:', this.logs.slice(-10).join('\n'));
        throw new Error(`FFmpeg failed or took too long (code ${exitCode})`);
      }
    } finally {
      this.ffmpeg.off('progress', handleProgress);
    }
  }

  async saveOutput(
    inputAudioFile: File,
    processedGlyphData: string,
    deviceId: DeviceId,
    customFilename?: string,
    options: Pick<RunOptions, 'timeoutMs' | 'signal'> = {}
  ): Promise<void> {
    if (!inputAudioFile) throw new Error('No input audio file provided');
    if (!processedGlyphData) throw new Error('No glyph data provided for export');

    const { composer, custom2 } = getDevice(deviceId);
    const title = sanitizeFilename(customFilename) || DEFAULT_FILENAME;

    await this.withTempFiles(async (tempFile) => {
      const input = tempFile(`input.${getAudioFileExtension(inputAudioFile)}`);
      const output = tempFile('output.ogg');
      await this.writeFile(input, inputAudioFile);

      const metadata = {
        AUTHOR: processedGlyphData,
        TITLE: title,
        COMPOSER: composer,
        ALBUM: kAlbum,
        CUSTOM1: session.watermark,
        CUSTOM2: custom2
      };
      await this.run(
        [
          ...['-i', input, '-strict', '-2'],
          ...Object.entries(metadata).flatMap(([key, value]) => ['-metadata', `${key}=${value}`]),
          ...['-c:a', 'opus', '-vn', '-map_metadata', '0:s:a:0', output]
        ],
        options
      );
      fileDownload(await this.readFile(output), `${title}_${getDateTime()}.ogg`);
    });
  }

  /** Returns the encoded glyphs stored in a file, or null if it has none. */
  async getGlyphData(inputAudioFile: File): Promise<string[] | null> {
    await this.withTempFiles(async (tempFile) => {
      const input = tempFile(`input.${getAudioFileExtension(inputAudioFile)}`);
      await this.writeFile(input, inputAudioFile);
      this.logs = [];
      // Only the log is needed, and it lists the tags even when the conversion itself fails.
      await this.ffmpeg.exec(['-i', input, '-map', '0', '-c', 'copy', '-f', 'ffmetadata', '-']);
    });

    return extractAuthor(this.logs.join('\n'));
  }

  getSaveProgress(): number {
    return this.savePercentage;
  }
}

/** Removes the extension first, because replacing the dot would hide it. */
export const sanitizeFilename = (name = '') =>
  name
    .trim()
    .replace(/\.ogg$/i, '')
    .replace(/[^a-zA-Z0-9_-]/g, '_');

/** FFmpeg logs tags as `AUTHOR : value` (wrapped over several lines) and as `AUTHOR=value`. */
function extractAuthor(ffmpegOutput: string): string[] | null {
  const matches = [
    ffmpegOutput.match(/AUTHOR\s*:\s*([\s\S]*?)(?:\n\s*\w+|$)/i),
    ffmpegOutput.match(/AUTHOR\s*=\s*([^\n\r;]+)/)
  ];
  const found = matches.flatMap((match) => (match?.[1] ? [match[1].replace(/[:\s]/g, '')] : []));
  return found.length > 0 ? found : null;
}

const EXTENSIONS: [extension: string, filename: RegExp, mimeType: RegExp][] = [
  ['mp3', /\.mp3$/i, /mpeg|mp3/i],
  ['m4a', /\.(m4a|aac)$/i, /mp4|aac|m4a/i],
  ['ogg', /\.ogg$/i, /ogg|opus/i],
  ['wav', /\.wav$/i, /wav/i],
  ['flac', /\.flac$/i, /flac/i],
  ['opus', /\.opus$/i, /opus/i]
];

function getAudioFileExtension({ name, type }: File): string {
  const match =
    EXTENSIONS.find(([, filename]) => filename.test(name)) ??
    EXTENSIONS.find(([, , mimeType]) => mimeType.test(type));
  return match?.[0] ?? 'ogg';
}

export default new FFmpegService();
