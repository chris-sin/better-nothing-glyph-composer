import { clamp } from '../draw/math';

export interface LookSettings {
  brightness: number;
  /** 0-1, where 0.5 leaves the picture as drawn. */
  contrast: number;
  glow: number;
}

/**
 * Below 0.5 dim parts get lighter. Above it they go dark and bright parts reach full light, so
 * that only the shapes that move with the music stay lit.
 */
function createContrast(contrast: number): (level: number) => number {
  if (contrast <= 0.5) return (level) => level ** (0.5 + contrast);
  const strength = contrast * 2 - 1;
  const black = 0.25 * strength;
  const white = 1 - 0.4 * strength;
  return (level) => {
    const stretched = clamp((level - black) / (white - black));
    const steep = stretched ** 2 * (3 - 2 * stretched);
    return stretched + (steep - stretched) * strength;
  };
}

/** Contrast, background glow and brightness. `curve` darkens the dim parts of an effect's drawing. */
export function createLook({ brightness, contrast, glow }: LookSettings, curve: number) {
  const applyContrast = createContrast(contrast);
  return (levels: Float32Array): void => {
    for (let i = 0; i < levels.length; i++) {
      levels[i] = Math.max(applyContrast(clamp(levels[i]) ** curve), glow) * brightness;
    }
  };
}
