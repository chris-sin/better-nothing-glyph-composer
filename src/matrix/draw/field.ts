import { CENTER, MATRIX_SIZE, type Pixel, PIXEL_COUNT, PIXELS } from '../lib/matrix';
import { soft } from './math';
import { distanceToSegment } from './paths';

const LAST = MATRIX_SIZE - 1;

/**
 * The picture an effect draws on, with a level per pixel from 0 (off) to 1. Overlapping shapes keep
 * the brighter level, because LEDs add light. Positions are in pixels from the top left.
 */
export class Field {
  readonly levels = new Float32Array(PIXEL_COUNT);

  get(x: number, y: number): number {
    return isInside(x, y) ? this.levels[y * MATRIX_SIZE + x] : 0;
  }

  /** Replaces the level of a pixel. */
  set(x: number, y: number, level: number): void {
    if (isInside(x, y)) this.levels[y * MATRIX_SIZE + x] = level;
  }

  /** Lights a pixel, given in whole numbers. */
  put(x: number, y: number, level: number): void {
    if (level > this.get(x, y)) this.set(x, y, Math.min(level, 1));
  }

  /** Replaces the level of every pixel. */
  paint(levelAt: (pixel: Pixel) => number): void {
    for (let i = 0; i < PIXEL_COUNT; i++) this.levels[i] = levelAt(PIXELS[i]);
  }

  /** Lights the pixels at most `reach` away from a point, horizontally and vertically. */
  area(cx: number, cy: number, reach: number, levelAt: (x: number, y: number) => number): void {
    this.box(cx - reach, cy - reach, cx + reach, cy + reach, levelAt);
  }

  private box(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    levelAt: (x: number, y: number) => number
  ): void {
    const [firstX, lastX] = [Math.max(0, Math.floor(x0)), Math.min(LAST, Math.ceil(x1))];
    const [firstY, lastY] = [Math.max(0, Math.floor(y0)), Math.min(LAST, Math.ceil(y1))];
    for (let y = firstY; y <= lastY; y++) {
      for (let x = firstX; x <= lastX; x++) this.put(x, y, levelAt(x, y));
    }
  }

  dot(cx: number, cy: number, radius: number, level: number, blur = 0.8): void {
    this.area(
      cx,
      cy,
      radius + blur,
      (x, y) => level * soft(radius, Math.hypot(x - cx, y - cy), blur)
    );
  }

  ring(cx: number, cy: number, radius: number, level: number, width = 1): void {
    this.area(
      cx,
      cy,
      radius + width + 1,
      (x, y) => level * soft(width / 2, Math.abs(Math.hypot(x - cx, y - cy) - radius))
    );
  }

  line(x0: number, y0: number, x1: number, y1: number, level: number, width = 1): void {
    const reach = width / 2 + 1;
    this.box(
      Math.min(x0, x1) - reach,
      Math.min(y0, y1) - reach,
      Math.max(x0, x1) + reach,
      Math.max(y0, y1) + reach,
      (x, y) => level * soft(width / 2, distanceToSegment(x, y, x0, y0, x1, y1), 0.8)
    );
  }

  /** Lines through all points. */
  path(points: (readonly [x: number, y: number])[], level: number, width = 1): void {
    for (let i = 1; i < points.length; i++) {
      this.line(...points[i - 1], ...points[i], level, width);
    }
  }

  outline(x0: number, y0: number, x1: number, y1: number, level: number): void {
    this.path(
      [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
        [x0, y0]
      ],
      level
    );
  }
}

const isInside = (x: number, y: number) => x >= 0 && x <= LAST && y >= 0 && y <= LAST;

/** Whether a position is on the round matrix. */
export const hasLed = (x: number, y: number) =>
  isInside(x, y) && PIXELS[y * MATRIX_SIZE + x].visible;

export const distanceFromCentre = (x: number, y: number) => Math.hypot(x - CENTER, y - CENTER);
