import { CENTER } from '../lib/matrix';
import type { Field } from './field';

/*
 * Crisp drawing in whole pixels: a pixel is lit or it isn't.
 */

/** Splits a drawing into rows. '#' is lit and '.' is off. */
export const art = (drawing: string): string[] =>
  drawing
    .trim()
    .split('\n')
    .map((row) => row.trim());

export function drawSprite(
  field: Field,
  rows: readonly string[],
  x: number,
  y: number,
  level: number
): void {
  rows.forEach((row, dy) =>
    [...row].forEach((mark, dx) => {
      if (mark === '#') field.put(x + dx, y + dy, level);
    })
  );
}

export function fillRect(
  field: Field,
  x: number,
  y: number,
  width: number,
  height: number,
  level: number
): void {
  for (let dy = 0; dy < height; dy++) {
    for (let dx = 0; dx < width; dx++) field.put(x + dx, y + dy, level);
  }
}

/** Turns off everything in a rectangle. */
export function cutRect(field: Field, x: number, y: number, width: number, height = 1): void {
  for (let dy = 0; dy < height; dy++) {
    for (let dx = 0; dx < width; dx++) field.set(x + dx, y + dy, 0);
  }
}

/** A filled circle in the middle column. `diameter` is odd. */
export function drawBall(field: Field, diameter: number, centreY: number, level: number): void {
  const reach = Math.floor(diameter / 2);
  for (let dy = -reach; dy <= reach; dy++) {
    for (let dx = -reach; dx <= reach; dx++) {
      if (Math.hypot(dx, dy) <= diameter / 2) field.put(CENTER + dx, centreY + dy, level);
    }
  }
}

/** A line one pixel wide (Bresenham's algorithm). Takes whole numbers. */
export function drawPixelLine(
  field: Field,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  level: number
): void {
  const [dx, dy] = [Math.abs(x1 - x0), -Math.abs(y1 - y0)];
  const [stepX, stepY] = [Math.sign(x1 - x0), Math.sign(y1 - y0)];
  let [x, y, error] = [x0, y0, dx + dy];
  field.put(x, y, level);
  while (x !== x1 || y !== y1) {
    const doubled = 2 * error;
    if (doubled >= dy) {
      error += dy;
      x += stepX;
    }
    if (doubled <= dx) {
      error += dx;
      y += stepY;
    }
    field.put(x, y, level);
  }
}
