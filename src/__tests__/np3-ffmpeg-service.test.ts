import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createMockAudioFile } from './test-utils';

const download = vi.hoisted(() => vi.fn());
vi.mock('js-file-download', () => ({ default: download }));

const fake = vi.hoisted(() => ({
  files: new Map<string, Uint8Array>(),
  exitCode: 0,
  load: vi.fn(async () => true),
  exec: vi.fn()
}));

vi.mock('@ffmpeg/util', () => ({
  fetchFile: async (file: File) => new Uint8Array(await file.arrayBuffer()),
  toBlobURL: async (url: string) => url
}));

vi.mock('@ffmpeg/ffmpeg', () => ({
  FFmpeg: class {
    on() {}
    off() {}
    load = fake.load;
    writeFile = async (path: string, data: Uint8Array) => fake.files.set(path, data);
    readFile = async (path: string) => fake.files.get(path);
    deleteFile = async (path: string) => {
      if (!fake.files.delete(path)) throw new Error('No such file');
    };
    exec = async (args: string[], timeout?: number) => {
      fake.exec(args, timeout);
      if (fake.exitCode === 0) fake.files.set(args[args.length - 1], new Uint8Array([1]));
      return fake.exitCode;
    };
  }
}));

async function createService() {
  vi.resetModules();
  return (await import('@/lib/ffmpeg_service')).default;
}

beforeEach(() => {
  fake.files.clear();
  fake.exitCode = 0;
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

describe('load', () => {
  it('fetches the core once, however often it is called', async () => {
    const service = await createService();
    await Promise.all([service.load(), service.load()]);
    await service.load();
    expect(fake.load).toHaveBeenCalledTimes(1);
  });

  it('can be retried after a failure', async () => {
    const service = await createService();
    fake.load.mockRejectedValueOnce(new Error('offline'));
    await expect(service.load()).rejects.toThrow('offline');
    await expect(service.load()).resolves.toBeUndefined();
  });
});

describe('saveOutput', () => {
  it.each([
    ['song.ogg', /^song_.+\.ogg$/],
    ['my song', /^my_song_.+\.ogg$/],
    ['  ', /^glyph_tone_.+\.ogg$/],
    [undefined, /^glyph_tone_.+\.ogg$/]
  ])('names the download after %j', async (filename, expected) => {
    const service = await createService();
    await service.saveOutput(createMockAudioFile(), 'data', 'NP3', filename);
    expect(download).toHaveBeenCalledWith(expect.anything(), expect.stringMatching(expected));
  });

  it('embeds the glyph data and the metadata of the device', async () => {
    const service = await createService();
    await service.saveOutput(createMockAudioFile(), 'glyphs', 'NP3');
    const [args] = fake.exec.mock.calls[0];
    expect(args).toContain('AUTHOR=glyphs');
    expect(args).toContain('CUSTOM2=625cols');
  });

  it('deletes its files afterwards', async () => {
    const service = await createService();
    await service.saveOutput(createMockAudioFile(), 'data', 'NP3');
    expect(fake.files.size).toBe(0);
  });

  it('rejects, downloads nothing and cleans up when FFmpeg reports an error', async () => {
    const service = await createService();
    fake.exitCode = 1;
    await expect(service.saveOutput(createMockAudioFile(), 'data', 'NP3')).rejects.toThrow(
      'FFmpeg failed'
    );
    expect(download).not.toHaveBeenCalled();
    expect(fake.files.size).toBe(0);
  });

  it('passes the time limit on to FFmpeg', async () => {
    const service = await createService();
    await service.saveOutput(createMockAudioFile(), 'data', 'NP3', 'a', { timeoutMs: 5000 });
    expect(fake.exec).toHaveBeenCalledWith(expect.anything(), 5000);
  });
});
