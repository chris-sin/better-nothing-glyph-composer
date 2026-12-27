import { CENTER, PIXELS } from '../lib/matrix';
import type { Field } from './field';
import { hasLed } from './field';
import { angleBetween, clamp, TAU, wrap } from './math';

/** Radius of each groove, from the outside in. */
export const GROOVES = [10.4, 8.9, 7.4, 5.9, 4.4];

interface Record {
  /** Turns since the start. */
  turns: number;
  /** Level (0-1) of each groove, 0 being the outermost. */
  grooveLevel: (groove: number) => number;
  /** Overall brightness of the grooves. */
  shine: number;
  /** Position of the tonearm, from 0 (at the edge) to 1 (near the label). */
  arm?: number;
  /** Brightness of the outline. */
  rim: number;
  seconds: number;
}

/** A vinyl record that fills the matrix. */
export function drawRecord(
  field: Field,
  { turns, grooveLevel, shine, arm, rim, seconds }: Record
): void {
  const spin = TAU * turns;
  const levels = GROOVES.map((_, groove) => clamp(grooveLevel(groove)));

  for (const { col, row, distance, angle } of PIXELS) {
    if (distance < 0.8) continue;
    if (distance < 3.3) {
      const isNotch = distance > 1.4 && angleBetween(angle, spin) < 0.55;
      if (!isNotch) field.put(col, row, 200 / 255);
      continue;
    }
    // The texture turns with the record, and the two reflections turn at half its speed.
    const texture = 0.62 + 0.38 * Math.cos(3 * (angle - spin));
    const fromReflection = wrap(angle + Math.PI / 4 - spin / 2, Math.PI) - Math.PI / 2;
    const reflection = Math.exp(-(fromReflection ** 2) / 0.12);
    const level = clamp((shine * (150 * texture + 105 * reflection)) / 255);
    GROOVES.forEach((radius, groove) => {
      const coverage = clamp(0.95 - Math.abs(distance - radius));
      field.put(col, row, level * levels[groove] * coverage);
    });
  }

  for (const { col, row } of OUTLINE) field.put(col, row, rim);
  if (arm !== undefined) drawArm(field, arm, seconds);
}

const OUTLINE = PIXELS.filter(
  ({ col, row, visible }) =>
    visible &&
    !(hasLed(col - 1, row) && hasLed(col + 1, row) && hasLed(col, row - 1) && hasLed(col, row + 1))
);

function drawArm(field: Field, position: number, seconds: number): void {
  const [pivotX, pivotY] = [CENTER + 8.5, CENTER - 7.5];
  const angle = ((80 + 60 * position) * Math.PI) / 180;
  const [dx, dy] = [11 * Math.cos(angle), 11 * Math.sin(angle)];
  for (let step = 0; step < 20; step++) {
    field.dot(pivotX + (dx * step) / 20, pivotY + (dy * step) / 20, 0.45, 235 / 255, 1);
  }
  field.dot(pivotX, pivotY, 1, 1, 1);
  const twinkle = (200 + 55 * Math.sin((seconds * 1000) / 90)) / 255;
  field.dot(pivotX + dx, pivotY + dy, 0.9, twinkle, 1);
}
