import type { ReactNode } from 'react';

/** Every light is a stroked line, in the 340×700 coordinates of the phone drawings. */
export type Shape = {
  d: string;
  width: number;
  cap: 'round' | 'butt';
  /** Undefined for the usual white light. */
  color?: string;
};

/** One physical light: how it looks when off, and the zones that can be lit separately. */
export type Light = {
  track: Shape;
  zones: Shape[];
  /** The edge of a light with several zones, which cuts them off at its round ends. */
  outline?: string;
};

/** A light and where its row numbers are written. */
export type PlacedLight = Light & { label: { x: number; y: number } };

type Span = [y: number, height: number];

export type PhoneBackDrawing = {
  /** Top and height of the buttons on each side of the frame. */
  buttons: { left: Span[]; right: Span[] };
  /** Everything behind the lights: cameras, coil, cover plates. */
  Hardware: () => ReactNode;
};

export type PhoneDrawing = PhoneBackDrawing & {
  /** In zone order, so that all their zones together are the columns of the exported CSV. */
  lights: PlacedLight[];
};

/** A phone with a Glyph Matrix: where the square around its LEDs is. */
export type MatrixPhoneDrawing = PhoneBackDrawing & {
  matrix: { cx: number; cy: number; size: number };
};

/** Colours of the plates under the glass. */
export const kPlate = { fill: '#181a20', stroke: '#262932' };
export const kRaisedPlate = { fill: '#1d2028', stroke: '#2c303a' };
export const kFlash = { fill: '#d9cca8', opacity: 0.7 };
export const kRedAccent = '#8f1d22';

const kWidth = 10.2;
/** Neighbouring zones overlap a little, so that no gap shows between them. */
const kOverlap = 0.1;

/** A point on a circle, in degrees clockwise from the right. */
export const polar = (cx: number, cy: number, r: number, degrees: number) => {
  const angle = (degrees * Math.PI) / 180;
  return `${(cx + r * Math.cos(angle)).toFixed(2)} ${(cy + r * Math.sin(angle)).toFixed(2)}`;
};

/** An arc in degrees, clockwise from the right. */
export function arc(cx: number, cy: number, r: number, start: number, end: number): string {
  const isLarge = Math.abs(end - start) > 180 ? 1 : 0;
  const isClockwise = end > start ? 1 : 0;
  const to = polar(cx, cy, r, end);
  return `M ${polar(cx, cy, r, start)} A ${r} ${r} 0 ${isLarge} ${isClockwise} ${to}`;
}

export const at = (x: number, y: number, light: Light): PlacedLight => ({
  ...light,
  label: { x, y }
});

export function strip(d: string, width = kWidth, cap: Shape['cap'] = 'round'): Light {
  const shape: Shape = { d, width, cap };
  return { track: shape, zones: [shape] };
}

/** Height of one square in a Glyph Bar, with the gap below it. */
const kBarPitch = 16.2;

/** One of the square lights below each other on Phone (4a) and (4b), counted from 0 at the top. */
export function barLight(x: number, barTop: number, index: number, isRed = false): PlacedLight {
  const top = barTop + index * kBarPitch;
  const shape: Shape = { d: `M ${x} ${top.toFixed(1)} v 14.8`, width: 14.2, cap: 'butt' };
  return at(x - 20, top + 13, {
    track: { ...shape, color: isRed ? kRedAccent : undefined },
    zones: [{ ...shape, color: isRed ? '#ff2d2d' : undefined }]
  });
}

export const barLights = (x: number, barTop: number, count: number): PlacedLight[] =>
  Array.from({ length: count }, (_, i) => barLight(x, barTop, i));

/**
 * Splits a line into zones of equal length, round ends included. `line` draws the part between two
 * positions, from 0 to `count` for all of it. The zones are straight cuts that go past both ends,
 * because the round ends can be longer than a zone; `outline` gives them their shape.
 */
function segments(
  count: number,
  width: number,
  line: (from: number, to: number) => string
): Pick<Light, 'zones'> {
  return {
    zones: Array.from({ length: count }, (_, i) => ({
      d: line(i === 0 ? -1 : i - kOverlap, i === count - 1 ? count + 1 : i + 1 + kOverlap),
      width,
      cap: 'butt'
    }))
  };
}

export function segmentedArc(
  count: number,
  [cx, cy, r]: [number, number, number],
  start: number,
  end: number,
  width = kWidth
): Light {
  const half = width / 2;
  const direction = Math.sign(end - start);
  const roundEnd = ((half / r) * 180 * direction) / Math.PI;
  const [first, length] = [start - roundEnd, end - start + 2 * roundEnd];
  const angle = (position: number) => first + (length * position) / count;
  const [along, back] = direction > 0 ? [1, 0] : [0, 1];
  const [outer, inner] = [r + half, r - half];
  const cap = `A ${half} ${half} 0 0 ${along}`;
  return {
    track: { d: arc(cx, cy, r, start, end), width, cap: 'round' },
    ...segments(count, width, (from, to) => arc(cx, cy, r, angle(from), angle(to))),
    outline: [
      `M ${polar(cx, cy, outer, start)} A ${outer} ${outer} 0 0 ${along} ${polar(cx, cy, outer, end)}`,
      `${cap} ${polar(cx, cy, inner, end)}`,
      `A ${inner} ${inner} 0 0 ${back} ${polar(cx, cy, inner, start)}`,
      `${cap} ${polar(cx, cy, outer, start)} Z`
    ].join(' ')
  };
}

export function segmentedBar(count: number, x: number, bottom: number, top: number): Light {
  const half = kWidth / 2;
  const length = bottom - top + 2 * half;
  const y = (position: number) => (bottom + half - (length * position) / count).toFixed(2);
  const [left, right] = [x - half, x + half];
  const cap = `A ${half} ${half} 0 0 1`;
  return {
    track: { d: `M ${x} ${bottom} V ${top}`, width: kWidth, cap: 'round' },
    ...segments(count, kWidth, (from, to) => `M ${x} ${y(from)} V ${y(to)}`),
    outline: `M ${left} ${bottom} V ${top} ${cap} ${right} ${top} V ${bottom} ${cap} ${left} ${bottom} Z`
  };
}

const clipId = (light: number) => `phone-light-${light}`;

/** The zones of all lights, in CSV order, with the outline that cuts them off. */
export const getZoneShapes = (lights: Light[]): (Shape & { clip?: string })[] =>
  lights.flatMap(({ zones, outline }, i) =>
    zones.map((zone) => ({ ...zone, clip: outline && `url(#${clipId(i)})` }))
  );

export const getOutlines = (lights: Light[]) =>
  lights.flatMap(({ outline }, i) => (outline ? [{ id: clipId(i), d: outline }] : []));
