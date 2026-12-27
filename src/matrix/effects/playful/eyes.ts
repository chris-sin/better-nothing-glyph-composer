import type { Field } from '../../draw/field';
import { clamp, soft } from '../../draw/math';
import { insideHeart } from '../../draw/paths';
import type { MusicPulse } from '../../sync/music_pulse';

/** Level inside an eye at an offset from its centre, where 1 is its edge. */
export const EYE_SHAPES = {
  Dot: (dx: number, dy: number) => soft(1, Math.hypot(dx, dy), 0.6),
  Heart: (dx: number, dy: number) => clamp(insideHeart(dx, dy) * 4 + 0.5),
  Star: (dx: number, dy: number) => {
    const edge = 0.55 + 0.45 * Math.cos(5 * (Math.atan2(dy, dx) + Math.PI / 2)) ** 2;
    return soft(edge, Math.hypot(dx, dy), 0.5);
  }
};
export type EyeShape = keyof typeof EYE_SHAPES;

interface Eye {
  x: number;
  y: number;
  radius: number;
  shape: EyeShape;
  /** 0 is open and 1 closed. */
  closed: number;
}

export function drawEye(field: Field, { x: cx, y: cy, radius, shape, closed }: Eye): void {
  if (closed > 0.6) return field.line(cx - radius, cy, cx + radius, cy, 1, 0.9);
  const height = radius * Math.max(1 - closed, 0.2);
  field.area(cx, cy, radius + 1.5, (x, y) =>
    EYE_SHAPES[shape]((x - cx) / radius, (y - cy) / height)
  );
}

/** Returns how closed the eyes are (0-1). They blink once every `everyBeats` beats. */
export function createBlinking(everyBeats: number) {
  let blinkStart = -Infinity;
  let lastBeat = -1;
  return ({ clock, frame }: MusicPulse): number => {
    if (clock !== lastBeat && clock % everyBeats === everyBeats - 1) blinkStart = frame;
    lastBeat = clock;
    const age = frame - blinkStart;
    return age < 5 ? age / 5 : clamp(1 - (age - 5) / 10);
  };
}
