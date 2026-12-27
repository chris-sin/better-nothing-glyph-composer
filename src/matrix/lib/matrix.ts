import type { MatrixDeviceId } from '@/lib/devices';

export { FPS } from '@/lib/consts';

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

/** The shape of a Glyph Matrix: a square of positions, of which those inside a circle have an LED. */
export interface Matrix {
  /** Always odd, so that there is a pixel in the middle. */
  size: number;
  center: number;
  pixels: readonly Pixel[];
}

/** Brightness (0-255) of every pixel, row by row. Writes are rounded and clamped by the array. */
export type Frame = Uint8ClampedArray;

/** `topRows` holds the LEDs per row for the top half and the middle; a matrix is symmetrical. */
function createMatrix(topRows: number[]): Matrix {
  const center = topRows.length - 1;
  const size = 2 * center + 1;
  const pixels = Array.from({ length: size * size }, (_, index) => {
    const [row, col] = [Math.floor(index / size), index % size];
    const [dx, dy] = [col - center, row - center];
    const width = topRows[Math.min(row, size - 1 - row)];
    return {
      row,
      col,
      distance: Math.hypot(dx, dy),
      angle: Math.atan2(dy, dx),
      visible: Math.abs(dx) <= (width - 1) / 2
    };
  });
  return { size, center, pixels };
}

export const MATRICES: Record<MatrixDeviceId, Matrix> = {
  NP3: createMatrix([7, 11, 15, 17, 19, 21, 21, 23, 23, 25, 25, 25, 25]),
  NP4a_Pro: createMatrix([5, 9, 11, 11, 13, 13, 13])
};

export const createFrame = ({ pixels }: Matrix): Frame => new Uint8ClampedArray(pixels.length);

/** Effects are designed for the Phone (3). Smaller matrices show them shrunk. */
export const DESIGN = MATRICES.NP3;
export const { size: MATRIX_SIZE, center: CENTER, pixels: PIXELS } = DESIGN;
export const PIXEL_COUNT = PIXELS.length;
