import { hash01 } from '../draw/math';
import type { MusicPulse } from '../sync/music_pulse';

interface GlanceOptions {
  /** How far the eyes move from the middle, in pixels. */
  reach: number;
  /** Frames a look is held at least, and at most when there is no hit. */
  minHold: number;
  maxHold?: number;
  seed: number;
}

/** Looks somewhere and holds it, then darts to a new place on a hit, as living eyes do. */
export function createGlances({ reach, minHold, maxHold = 240, seed }: GlanceOptions) {
  let [x, y, targetX, targetY, held] = [0, 0, 0, 0, 0];
  return ({ hit, beats, frame, pulse }: MusicPulse): [x: number, y: number] => {
    held++;
    if ((hit && held > minHold) || held > maxHold) {
      held = 0;
      const look = beats * 7 + Math.floor(frame / maxHold);
      const isMiddle = hash01(look, seed) < 0.3;
      const random = (offset: number) => (isMiddle ? 0 : hash01(look, seed + offset) * 2 - 1);
      [targetX, targetY] = [random(1) * reach, random(2) * reach * 0.6];
    }
    const speed = 0.3 + 0.3 * pulse;
    x += (targetX - x) * speed;
    y += (targetY - y) * speed;
    return [x, y];
  };
}
