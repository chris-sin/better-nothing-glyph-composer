import { FPS, type Matrix } from '../lib/matrix';

/** Flashing more than three times per second can cause seizures (WCAG 2.3.1). */
export const MIN_FLASH_GAP = FPS / 3;
/** The whole matrix getting this much brighter within three frames counts as a flash. */
export const FLASH_RISE = 0.2;
const ALLOWED_RISE = FLASH_RISE * 0.95;

/** Dims a flash that comes too soon after the last one. Must be given the frames in order. */
export function createFlashLimit({ pixels }: Matrix) {
  const leds = pixels.flatMap(({ visible }, index) => (visible ? [index] : []));
  const recent: number[] = [];
  let sinceFlash = MIN_FLASH_GAP;
  return (levels: Float32Array): void => {
    let mean = leds.reduce((sum, index) => sum + levels[index], 0) / leds.length;
    sinceFlash++;
    if (recent.length === 3) {
      const before = Math.min(...recent);
      if (mean - before > ALLOWED_RISE) {
        if (sinceFlash >= MIN_FLASH_GAP) {
          sinceFlash = 0;
        } else {
          const scale = (before + ALLOWED_RISE * 0.95) / mean;
          for (let i = 0; i < levels.length; i++) levels[i] *= scale;
          mean *= scale;
        }
      }
      recent.shift();
    }
    recent.push(mean);
  };
}
