import { clamp, TAU } from './math';

type Point = readonly [x: number, y: number];

/** Closed shapes of about -1 to 1 in size. Each gives the point at a part (0-1) of the way round. */
export const PATHS = {
  Infinity: (t: number): Point => {
    const angle = TAU * t;
    const scale = 1 + Math.sin(angle) ** 2;
    return [Math.cos(angle) / scale, ((Math.sin(angle) * Math.cos(angle)) / scale) * 1.3];
  },
  Heart: (t: number): Point => {
    const angle = TAU * t;
    const height =
      13 * Math.cos(angle) -
      5 * Math.cos(2 * angle) -
      2 * Math.cos(3 * angle) -
      Math.cos(4 * angle);
    return [Math.sin(angle) ** 3 * 0.95, -height / 17 + 0.05];
  },
  Star: (t: number): Point => {
    const corner = Math.floor(t * 10);
    const mix = t * 10 - corner;
    const [x0, y0] = starCorner(corner);
    const [x1, y1] = starCorner(corner + 1);
    return [x0 + (x1 - x0) * mix, y0 + (y1 - y0) * mix];
  },
  Circle: (t: number): Point => [Math.cos(TAU * t - Math.PI / 2), Math.sin(TAU * t - Math.PI / 2)]
};

export type PathName = keyof typeof PATHS;

function starCorner(index: number): Point {
  const radius = index % 2 === 0 ? 1 : 0.42;
  const angle = (TAU * index) / 10 - Math.PI / 2;
  return [radius * Math.cos(angle), radius * Math.sin(angle)];
}

/** How far a point is inside a heart of size 1: positive inside, about 0 on its edge. */
export function insideHeart(x: number, y: number): number {
  const px = Math.abs(x) * 1.15;
  const py = -y * 1.15 + 0.25;
  const q = px * px + py * py - 1;
  return px * px * py * py * py - q * q * q;
}

export function distanceToSegment(
  x: number,
  y: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number
): number {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : clamp(((x - x0) * dx + (y - y0) * dy) / length);
  return Math.hypot(x - (x0 + t * dx), y - (y0 + t * dy));
}

/** Shading of a ball at an offset from its centre, lit from the direction (`lightX`, `lightY`). */
export function shadeOfBall(
  dx: number,
  dy: number,
  radius: number,
  lightX: number,
  lightY: number
): number {
  const [nx, ny] = [dx / radius, dy / radius];
  const nz = 1 - nx * nx - ny * ny;
  if (nz <= 0) return 0;
  const lightZ = Math.sqrt(Math.max(0, 1 - lightX * lightX - lightY * lightY));
  return Math.max(0, nx * lightX + ny * lightY + Math.sqrt(nz) * lightZ);
}
