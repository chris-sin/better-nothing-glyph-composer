/** The Phone (3) Glyph Matrix: 25×25 positions, of which 489 inside a circle have an LED. */
export const MATRIX_SIZE = 25;
export const PIXEL_COUNT = MATRIX_SIZE * MATRIX_SIZE;
export const CENTER = 12;
export { FPS } from '@/lib/consts';

/** Brightness (0-255) of every pixel, row by row. Writes are rounded and clamped by the array. */
export type Frame = Uint8ClampedArray;

export const createFrame = (): Frame => new Uint8ClampedArray(PIXEL_COUNT);

export interface Pixel {
  row: number;
  col: number;
  /** Distance from the centre, in pixels. */
  distance: number;
  /** Direction from the centre in radians, -π to π, clockwise from the right. */
  angle: number;
  /** Whether there is an LED at this position. */
  visible: boolean;
}

/** LEDs per row for the top half; the matrix is symmetrical. */
const ROW_WIDTHS = [7, 11, 15, 17, 19, 21, 21, 23, 23, 25, 25, 25, 25];

export const PIXELS: readonly Pixel[] = Array.from({ length: PIXEL_COUNT }, (_, index) => {
  const row = Math.floor(index / MATRIX_SIZE);
  const col = index % MATRIX_SIZE;
  const [dx, dy] = [col - CENTER, row - CENTER];
  const width = ROW_WIDTHS[Math.min(row, MATRIX_SIZE - 1 - row)];
  return {
    row,
    col,
    distance: Math.hypot(dx, dy),
    angle: Math.atan2(dy, dx),
    visible: Math.abs(dx) <= (width - 1) / 2
  };
});
