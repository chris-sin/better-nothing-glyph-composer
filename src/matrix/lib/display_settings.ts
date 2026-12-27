import type { Frame, Matrix } from './matrix';

/** Adjustments applied to every frame, identically in the preview and in the exported file. */
export interface DisplaySettings {
  /** Added to the brightness, -100 to 100. */
  brightness: number;
  /** Multiplies the distance from mid grey; 1 is neutral. */
  contrast: number;
  gamma: number;
  inversion: boolean;
  /** Pixels at or below this level (0-255) stay off. */
  threshold: number;
}

type MediaKind = 'audio' | 'video';

/**
 * Videos need a high threshold to separate the subject from its background.
 * Effects draw on black, so theirs only removes barely visible pixels.
 */
export const defaultDisplaySettings = (kind: MediaKind): DisplaySettings => ({
  brightness: 0,
  contrast: 1,
  gamma: 1,
  inversion: false,
  threshold: kind === 'video' ? 128 : 8
});

const clamp = (value: number) => Math.max(0, Math.min(255, value));

/** Output level (0-255, 0 = off) for each of the 256 input levels. */
export function createToneMap(settings: DisplaySettings): number[] {
  return Array.from({ length: 256 }, (_, input) => {
    let level = clamp(input + settings.brightness);
    level = clamp((level - 128) * settings.contrast + 128);
    level = 255 * (level / 255) ** (1 / settings.gamma);
    if (settings.inversion) level = 255 - level;
    return level > settings.threshold ? level : 0;
  });
}

/** Final level of every pixel. Positions without an LED are 0. */
export const applyToneMap = (frame: Frame, toneMap: number[], { pixels }: Matrix): number[] =>
  pixels.map(({ visible }, index) => (visible ? toneMap[frame[index]] : 0));
