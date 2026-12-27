import { CLEAR, type Drawing } from './drawings';
import type { Matrix } from './matrix';

export type Tool = 'pen' | 'eraser' | 'fill';

export interface Brush {
  tool: Tool;
  /** 0-255. 0 draws darkness over the effect. */
  level: number;
  /** Width in pixels. */
  size: number;
  /** Draws the same on the other side. */
  isMirrored: boolean;
}

type Point = readonly [col: number, row: number];

/** Every pixel on the way, so that a quick stroke has no gaps. */
function pointsBetween([x0, y0]: Point, [x1, y1]: Point): Point[] {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  return Array.from({ length: steps + 1 }, (_, i) => [
    Math.round(x0 + ((x1 - x0) * i) / steps),
    Math.round(y0 + ((y1 - y0) * i) / steps)
  ]);
}

/** The connected pixels with the same level as the one that was clicked. */
function floodFrom(drawing: Drawing, [col, row]: Point, { size, pixels }: Matrix): number[] {
  const wanted = drawing[row * size + col];
  const found = new Set([row * size + col]);
  for (const index of found) {
    const x = index % size;
    const neighbours = [index - size, index + size, x > 0 ? index - 1 : -1];
    if (x < size - 1) neighbours.push(index + 1);
    for (const next of neighbours)
      if (pixels[next]?.visible && drawing[next] === wanted) found.add(next);
  }
  return [...found];
}

/** The pixels under the brush, all the way from one point to another. */
function strokeBetween(from: Point, to: Point, width: number, size: number): number[] {
  const before = Math.floor((width - 1) / 2);
  return pointsBetween(from, to).flatMap(([x, y]) =>
    Array.from({ length: width ** 2 }, (_, i) => {
      const [col, row] = [x - before + (i % width), y - before + Math.floor(i / width)];
      return col >= 0 && col < size ? row * size + col : -1;
    })
  );
}

const mirror = (index: number, size: number) => index + size - 1 - 2 * (index % size);

/** Returns the drawing with a stroke from one pixel to another added to it. */
export function applyBrush(
  drawing: Drawing,
  { tool, level, size: width, isMirrored }: Brush,
  from: Point,
  to: Point,
  matrix: Matrix
): Drawing {
  const { size, pixels } = matrix;
  const painted =
    tool === 'fill' ? floodFrom(drawing, to, matrix) : strokeBetween(from, to, width, size);
  const next = drawing.slice();
  for (const index of painted) {
    if (!pixels[index]?.visible) continue;
    const value = tool === 'eraser' ? CLEAR : level;
    next[index] = value;
    if (isMirrored) next[mirror(index, size)] = value;
  }
  return next;
}
