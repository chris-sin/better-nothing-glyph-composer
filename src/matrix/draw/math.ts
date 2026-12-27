import { clamp } from '@/lib/math';
import { FPS } from '../lib/matrix';

export const TAU = 2 * Math.PI;

export { clamp };

/** Always gives the same "random" number (0-1) for the same whole numbers. */
export function hash01(a: number, b: number, seed = 0x5bd1e995): number {
  let hash = Math.imul(a, 0x27d4eb2d) ^ Math.imul(b, 0x165667b1) ^ seed;
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
  hash = Math.imul(hash ^ (hash >>> 12), 0x297a2d39);
  return ((hash ^ (hash >>> 15)) >>> 1) / 0x7fffffff;
}

/** `value` brought into 0 up to `period`. */
export const wrap = (value: number, period = TAU) => ((value % period) + period) % period;

/** Distance between two angles, 0 to π. */
export const angleBetween = (a: number, b: number) => Math.abs(wrap(a - b + Math.PI) - Math.PI);

/** 1 inside `edge` and 0 outside it, blurred over `blur` pixels. */
export const soft = (edge: number, distance: number, blur = 0.6) =>
  clamp(0.5 + (edge - distance) / blur);

/** Brightness at `distance` from the centre of a ring. */
export const ringAt = (distance: number, radius: number, width: number) =>
  soft(width / 2, Math.abs(distance - radius));

/** Fast start, gentle stop. */
export const easeOut = (progress: number) => 1 - (1 - clamp(progress)) ** 3;

/** Reads a list at a position from 0 (first item) to 1 (last), blending neighbours. */
export function sampleAt(values: ArrayLike<number>, position: number): number {
  const x = clamp(position) * (values.length - 1);
  const index = Math.min(Math.floor(x), values.length - 2);
  const mix = x - index;
  return values[index] * (1 - mix) + values[index + 1] * mix;
}

/** Share of its brightness that a fading light keeps per frame. */
export const fadePerFrame = (fadeMs: number) => Math.exp(-1000 / (fadeMs * FPS));

/** A value that chases its target and overshoots, like a needle or a landing jump. */
export class Spring {
  target: number;
  speed = 0;

  constructor(
    public value: number,
    private stiffness: number,
    private damping: number
  ) {
    this.target = value;
  }

  /** Call once per frame. */
  step(): number {
    this.speed = (this.speed + (this.target - this.value) * this.stiffness) * this.damping;
    this.value += this.speed;
    return this.value;
  }

  kick(by: number): void {
    this.speed += by;
  }
}

/** Rounds a moving value to whole pixels without flickering between two of them. */
export function createSteadyRounding() {
  let current: number | undefined;
  return (value: number): number => {
    if (current === undefined || Math.abs(value - current) >= 0.65) current = Math.round(value);
    return current;
  };
}
