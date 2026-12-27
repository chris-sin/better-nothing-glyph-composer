import { distanceFromCentre } from '../../draw/field';
import { MATRIX_SIZE } from '../../lib/matrix';
import { count, range } from '../params';
import { bandZone, defineZoneEffect, growing, randomZone, zoneHash } from './zone_effect';

/** Position of each item after sorting all of them by `valueOf`. */
function ranks(length: number, valueOf: (item: number) => number): number[] {
  const sorted = Array.from({ length }, (_, item) => item).sort((a, b) => valueOf(a) - valueOf(b));
  const result: number[] = [];
  sorted.forEach((item, rank) => (result[item] = rank));
  return result;
}

export const halftone = defineZoneEffect({
  id: 'halftone',
  name: 'Halftone',
  description: "A print dot screen: each cell's dot swells to solid as its band gets louder",
  fade: 200,
  params: { cell: count('Cell size', 3, 7, 5) },
  layout: ({ cell }) => {
    const cells = Math.ceil(MATRIX_SIZE / cell);
    const middle = (cell - 1) / 2;
    // Dots grow from the middle of their cell, and the cell in the centre hears the lowest bass.
    const fillOrder = ranks(
      cell * cell,
      (i) => ((i % cell) - middle) ** 2 + (Math.floor(i / cell) - middle) ** 2 + 0.01 * i
    );
    const bandOfCell = ranks(cells * cells, (i) =>
      distanceFromCentre((i % cells) * cell + middle, Math.floor(i / cells) * cell + middle)
    );
    return ({ col, row }) => {
      const order = fillOrder[(row % cell) * cell + (col % cell)] / (cell * cell - 1);
      const band = bandOfCell[Math.floor(row / cell) * cells + Math.floor(col / cell)];
      return bandZone(band, cells * cells, growing(order * 0.92, 0.06), [40, 12_000]);
    };
  }
});

export const nightSky = defineZoneEffect({
  id: 'starfield',
  name: 'Night sky',
  description: 'Stars that each answer one sliver of the spectrum; Background glow adds a sky',
  fade: 180,
  params: { stars: range('Stars', 0.1, 0.6, 0.3) },
  layout:
    ({ stars }) =>
    ({ col: x, row: y }) =>
      zoneHash(x, y) > stars
        ? null
        : randomZone(zoneHash(y * 31 + 7, x * 17 + 3), 1.3, 0.1 + zoneHash(x * 5, y * 11) * 0.4)
});

export const glitch = defineZoneEffect({
  id: 'glitch',
  name: 'Glitch',
  description: 'Slabs that snap on and off, one band each, in shuffled order',
  fade: 140,
  params: { height: count('Slab height', 1, 4, 2), split: count('Pieces per slab', 1, 3, 2) },
  layout: ({ height, split }) => {
    const slabs = Math.ceil(MATRIX_SIZE / height);
    const shuffled = Array.from({ length: slabs }, (_, i) => i).sort(
      (a, b) => zoneHash(a, 99) - zoneHash(b, 99)
    );
    return ({ col, row }) => {
      const slab = Math.floor(row / height);
      const piece = Math.floor((col * split) / MATRIX_SIZE);
      const from = 0.45 + zoneHash(slab, 3 + piece) * 0.2;
      const limits = { from, to: from + 0.08 };
      return bandZone(shuffled[slab] * split + piece, slabs * split, limits, [40, 14_000]);
    };
  }
});

export const fizz = defineZoneEffect({
  id: 'scatter',
  name: 'Fizz',
  description: 'Every LED on its own random frequency and threshold; Pattern reshuffles them',
  fade: 210,
  params: { pattern: count('Pattern', 1, 12, 1) },
  layout:
    ({ pattern }) =>
    ({ col: x, row: y }) => {
      const seed = pattern * 101;
      const pitch = zoneHash(x * 13 + 1 + seed, y * 7 + 5);
      return randomZone(pitch, 1.2, 0.1 + zoneHash(y * 3 + seed, x * 23) * 0.6);
    }
});
