import { CLEAR, type Drawing } from './drawings';
import type { Matrix } from './matrix';

export type Tool = 'pen' | 'eraser' | 'fill' | 'line' | 'rectangle' | 'ellipse' | 'move';

export interface Brush {
  tool: Tool;
  /** 0-255. 0 draws darkness over the effect. */
  level: number;
  /** Width in pixels. */
  size: number;
  /** Draws the same on the other side: left and right, top and bottom, or in all four quarters. */
  mirrorsColumns: boolean;
  mirrorsRows: boolean;
}

export type Point = readonly [col: number, row: number];

/** Pen and eraser follow the pointer. The others are worked out from where the drag began. */
export const isFreehand = (tool: Tool) => tool === 'pen' || tool === 'eraser';

/** Every pixel on the way, so that a quick stroke has no gaps. */
function lineBetween([x0, y0]: Point, [x1, y1]: Point): Point[] {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  return Array.from({ length: steps + 1 }, (_, i) => [
    Math.round(x0 + ((x1 - x0) * i) / steps),
    Math.round(y0 + ((y1 - y0) * i) / steps)
  ]);
}

function rectangleBetween([x0, y0]: Point, [x1, y1]: Point): Point[] {
  const corners: Point[] = [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1]
  ];
  return corners.flatMap((corner, i) => lineBetween(corner, corners[(i + 1) % 4]));
}

function ellipseBetween([x0, y0]: Point, [x1, y1]: Point): Point[] {
  const [width, height] = [Math.abs(x1 - x0), Math.abs(y1 - y0)];
  const steps = 8 * Math.max(width, height, 1);
  return Array.from({ length: steps }, (_, i) => {
    const angle = (2 * Math.PI * i) / steps;
    return [
      Math.round((x0 + x1) / 2 + (width / 2) * Math.cos(angle)),
      Math.round((y0 + y1) / 2 + (height / 2) * Math.sin(angle))
    ];
  });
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

/** Makes a path as wide as the brush. */
function widen(path: Point[], width: number, size: number): number[] {
  const before = Math.floor((width - 1) / 2);
  return path.flatMap(([x, y]) =>
    Array.from({ length: width ** 2 }, (_, i) => {
      const [col, row] = [x - before + (i % width), y - before + Math.floor(i / width)];
      return col >= 0 && col < size ? row * size + col : -1;
    })
  );
}

/** Adds the pixels on the other sides, and leaves out what has no LED. */
function mirror(indexes: number[], brush: Brush, { size, pixels }: Matrix): number[] {
  const flipColumn = (index: number) => index + size - 1 - 2 * (index % size);
  const flipRow = (index: number) => index + size * (size - 1 - 2 * Math.floor(index / size));
  let all = indexes.filter((index) => pixels[index]?.visible);
  if (brush.mirrorsColumns) all = [...all, ...all.map(flipColumn)];
  if (brush.mirrorsRows) all = [...all, ...all.map(flipRow)];
  return all;
}

/** The pixels a click would draw on, to show them before. */
export const footprint = (brush: Brush, point: Point, matrix: Matrix): number[] =>
  brush.tool === 'move'
    ? []
    : mirror(widen([point], brush.tool === 'fill' ? 1 : brush.size, matrix.size), brush, matrix);

function shift(drawing: Drawing, [x0, y0]: Point, [x1, y1]: Point, { size, pixels }: Matrix) {
  return drawing.map((_, index) => {
    const { col, row, visible } = pixels[index];
    const [x, y] = [col - (x1 - x0), row - (y1 - y0)];
    const isInside = x >= 0 && x < size && y >= 0 && y < size;
    return visible && isInside ? drawing[y * size + x] : CLEAR;
  });
}

const PATHS = {
  pen: lineBetween,
  eraser: lineBetween,
  line: lineBetween,
  rectangle: rectangleBetween,
  ellipse: ellipseBetween
};

/** Returns the drawing after the tool was dragged from one pixel to another. */
export function applyBrush(
  drawing: Drawing,
  brush: Brush,
  from: Point,
  to: Point,
  matrix: Matrix
): Drawing {
  const { tool, level, size } = brush;
  if (tool === 'move') return shift(drawing, from, to, matrix);
  const painted =
    tool === 'fill'
      ? floodFrom(drawing, to, matrix)
      : widen(PATHS[tool](from, to), size, matrix.size);
  const next = drawing.slice();
  for (const index of mirror(painted, brush, matrix))
    next[index] = tool === 'eraser' ? CLEAR : level;
  return next;
}
