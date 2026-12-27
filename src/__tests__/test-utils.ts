import type { GlyphBlock, GlyphStore } from '@/lib/glyph_model';

export function createMockFile(
  name: string,
  type: string,
  content: string | Uint8Array<ArrayBuffer> = 'mock content'
): File {
  return new File([content], name, { type });
}

export const createMockVideoFile = (name = 'test-video.mp4') => createMockFile(name, 'video/mp4');

export const createMockAudioFile = (name = 'test-audio.wav') => createMockFile(name, 'audio/wav');

export function createMockGlyphBlock(overrides: Partial<GlyphBlock> = {}): GlyphBlock {
  return {
    id: 'test-id-1',
    glyphId: 0,
    startTimeMilis: 0,
    durationMilis: 1000,
    startingBrightness: 2048,
    isSelected: false,
    effectId: 0,
    effectData: [2048, 2048, 2048],
    ...overrides
  };
}

export function createMockGlyphStore(zoneCount = 5, blocksPerZone = 1): GlyphStore {
  const createRow = (glyphId: number) =>
    Array.from({ length: blocksPerZone }, (_, index) =>
      createMockGlyphBlock({
        id: `test-id-${glyphId}-${index}`,
        glyphId,
        startTimeMilis: index * 1000
      })
    );
  return Object.fromEntries(
    Array.from({ length: zoneCount }, (_, glyphId) => [glyphId, createRow(glyphId)])
  );
}

/** Only used by `export.test.ts`; delete it together with those tests. */
export function createMockVideoProcessingResult(frameCount = 10, duration = 1000) {
  const frames = Array.from({ length: frameCount }, (_, frameNumber) => ({
    frameNumber,
    timestamp: frameNumber * 16.666,
    brightnessMap: Array.from({ length: 25 }, (): number[] => Array(25).fill(128)),
    pixelStates: Array<boolean>(625).fill(false),
    brightnessValues: Array<number>(625).fill(128)
  }));
  return {
    audioFile: createMockAudioFile(),
    processedVideoFile: createMockFile('processed.png', 'image/png'),
    frameAnalyses: frames,
    displayFrames: frames,
    totalFrames: frameCount,
    duration,
    fps: 60,
    displayDuration: duration,
    originalFileType: 'video' as const
  };
}
