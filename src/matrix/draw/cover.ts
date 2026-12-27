import { clamp } from './math';

/** Fine enough to zoom and turn the picture smoothly on 25 pixels. */
export const COVER_SIZE = 48;
export const COVER_STYLES = ['Shades', 'Outline', 'Two-tone'] as const;
const [, OUTLINE, TWO_TONE] = [0, 1, 2];
const MIN_CONTRAST = 0.25;

/** Brightness (0-1) at a position from -1 to 1 across the picture, in one of `COVER_STYLES`. */
export type Cover = (x: number, y: number, style: number) => number;

const readAt = (cells: Float32Array, x: number, y: number) =>
  cells[clamp(y, 0, COVER_SIZE - 1) * COVER_SIZE + clamp(x, 0, COVER_SIZE - 1)];

/** `cells` holds the brightness (0-1) of 48×48 pixels. It is stretched to use the full range. */
export function createCover(cells: Float32Array): Cover {
  const darkest = Math.min(...cells);
  const scale = Math.max(Math.max(...cells) - darkest, MIN_CONTRAST);
  const shades = cells.map((cell) => clamp((cell - darkest) / scale));
  const outlines = findOutlines(shades);

  return (x, y, style) => {
    if (Math.abs(x) > 1 || Math.abs(y) > 1) return 0;
    const picture = style === OUTLINE ? outlines : shades;
    const [column, row] = [x, y].map((position) => ((position + 1) / 2) * (COVER_SIZE - 1));
    const [left, top] = [column, row].map((at) => Math.min(Math.floor(at), COVER_SIZE - 2));
    const [mixX, mixY] = [column - left, row - top];
    const level =
      (readAt(picture, left, top) * (1 - mixX) + readAt(picture, left + 1, top) * mixX) *
        (1 - mixY) +
      (readAt(picture, left, top + 1) * (1 - mixX) + readAt(picture, left + 1, top + 1) * mixX) *
        mixY;
    return style === TWO_TONE ? Number(level >= 0.5) : level;
  };
}

/** Sobel filter: bright where the picture changes. */
function findOutlines(shades: Float32Array): Float32Array {
  return shades.map((_, index) => {
    const [x, y] = [index % COVER_SIZE, Math.floor(index / COVER_SIZE)];
    const at = (dx: number, dy: number) => readAt(shades, x + dx, y + dy);
    const across = at(1, -1) + 2 * at(1, 0) + at(1, 1) - at(-1, -1) - 2 * at(-1, 0) - at(-1, 1);
    const down = at(-1, 1) + 2 * at(0, 1) + at(1, 1) - at(-1, -1) - 2 * at(0, -1) - at(1, -1);
    return clamp(Math.hypot(across, down) / 2.5);
  });
}

/** Shown for songs without album art: a sun above rippling rings. */
export const PLACEHOLDER_COVER = createCover(
  Float32Array.from({ length: COVER_SIZE ** 2 }, (_, index) => {
    const x = ((index % COVER_SIZE) / (COVER_SIZE - 1)) * 2 - 1;
    const y = (Math.floor(index / COVER_SIZE) / (COVER_SIZE - 1)) * 2 - 1;
    const isSun = Math.hypot(x + 0.25, y + 0.25) < 0.35;
    const rings = 0.5 + 0.5 * Math.sin(Math.hypot(x - 0.3, y - 0.3) * 14);
    return isSun ? 1 : (rings * 0.45 * (1 - y)) / 2 + 0.1;
  })
);
