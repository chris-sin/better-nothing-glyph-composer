import { CENTER } from '../lib/matrix';
import type { Field } from './field';
import { TAU } from './math';

type Point3 = readonly [x: number, y: number, z: number];

/** A 3D wireframe of about -1 to 1 in size: corners, and the pairs of corners that are joined. */
interface Solid {
  corners: Point3[];
  edges: (readonly [from: number, to: number])[];
}

/** `count` corners on a circle around the vertical axis. */
const horizontalRing = (count: number, radius: number, y: number): Point3[] =>
  Array.from({ length: count }, (_, i) => [
    Math.cos((i * TAU) / count) * radius,
    y,
    Math.sin((i * TAU) / count) * radius
  ]);

const range = (length: number) => Array.from({ length }, (_, i) => i);

const cube: Solid = {
  corners: range(8).map((i) => [i & 4 ? 0.7 : -0.7, i & 2 ? 0.7 : -0.7, i & 1 ? 0.7 : -0.7]),
  edges: range(8).flatMap((i) =>
    [1, 2, 4].flatMap((bit) => (i & bit ? [] : [[i, i | bit] as const]))
  )
};

const pyramid: Solid = {
  corners: [[0, -1, 0], ...horizontalRing(4, 0.9, 0.6)],
  edges: range(4).flatMap((i) => [
    [0, i + 1],
    [i + 1, ((i + 1) % 4) + 1]
  ])
};

const diamond: Solid = {
  corners: [[0, -1, 0], [0, 1, 0], ...horizontalRing(4, 0.75, 0)],
  edges: range(4).flatMap((i) => [
    [0, i + 2],
    [1, i + 2],
    [i + 2, ((i + 1) % 4) + 2]
  ])
};

const COIN_SIDES = 12;
const coin: Solid = {
  corners: range(COIN_SIDES).flatMap((i) => {
    const angle = (i * TAU) / COIN_SIDES;
    return [-0.12, 0.12].map((z): Point3 => [Math.cos(angle), Math.sin(angle), z]);
  }),
  edges: range(COIN_SIDES).flatMap((i) => {
    const next = (i + 1) % COIN_SIDES;
    return [
      [2 * i, 2 * next],
      [2 * i + 1, 2 * next + 1],
      [2 * i, 2 * i + 1]
    ];
  })
};

export const SOLIDS = { Cube: cube, Pyramid: pyramid, Diamond: diamond, Coin: coin };

interface Placement {
  yaw: number;
  pitch: number;
  roll: number;
  /** Pixels per unit. */
  scale: number;
  level: number;
  width: number;
}

const VIEWER_DISTANCE = 3.2;

/** Draws a solid in the centre, with its far edges dimmer. */
export function drawWireframe(
  field: Field,
  { corners, edges }: Solid,
  { yaw, pitch, roll, scale, level, width }: Placement
): void {
  const placed = corners.map((corner): Point3 => {
    const [x, y, z] = rotate(corner, yaw, pitch, roll);
    const perspective = (scale * VIEWER_DISTANCE) / (VIEWER_DISTANCE - z);
    return [CENTER + x * perspective, CENTER + y * perspective, z];
  });
  for (const [from, to] of edges) {
    const [x0, y0, z0] = placed[from];
    const [x1, y1, z1] = placed[to];
    const nearness = ((z0 + z1) / 2 + 1) / 2;
    field.line(x0, y0, x1, y1, level * (0.5 + 0.5 * nearness), width);
  }
}

function rotate([x, y, z]: Point3, yaw: number, pitch: number, roll: number): Point3 {
  const turn = (a: number, b: number, angle: number) => [
    a * Math.cos(angle) - b * Math.sin(angle),
    a * Math.sin(angle) + b * Math.cos(angle)
  ];
  const [z1, x1] = turn(z, x, yaw);
  const [y2, z2] = turn(y, z1, pitch);
  const [x3, y3] = turn(x1, y2, roll);
  return [x3, y3, z2];
}
