import { angleBetween, clamp, TAU, wrap } from '../../draw/math';
import { CENTER, MATRIX_SIZE } from '../../lib/matrix';
import { count, range, toggle } from '../params';
import { bandZone, defineZoneEffect, EDGE, growing } from './zone_effect';

/** Bass drum at the centre of a shape. */
const kick = (highHz: number, from: number, to: number) => ({ lowHz: 35, highHz, from, to });

const GALAXY_CORE = 0.14;
const GALAXY_BANDS = 10;

export const dotGalaxy = defineZoneEffect({
  id: 'spiral',
  name: 'Dot galaxy',
  description:
    'Spiral arms of dots, bass at the core and treble at the tips, swelling with the music',
  fade: 260,
  params: { arms: count('Arms', 2, 5, 3), twist: range('Twist', 0.3, 1.5, 0.85) },
  layout:
    ({ arms, twist }) =>
    ({ distance, angle }) => {
      if (distance < GALAXY_CORE) return kick(100, 0.05, 0.5);
      const acrossArm = Math.abs(wrap((angle / TAU + distance * twist) * arms, 1) - 0.5) * 2;
      const band = Math.floor(((distance - GALAXY_CORE) / (1 - GALAXY_CORE)) * GALAXY_BANDS);
      const limits = growing(acrossArm, 0.2);
      return bandZone(clamp(band, 0, GALAXY_BANDS - 1), GALAXY_BANDS, limits, [40, 12_000]);
    }
});

export const glyphBurst = defineZoneEffect({
  id: 'sunburst',
  name: 'Glyph burst',
  description: 'Mirrored spokes shoot out from a kick core, one band each',
  fade: 210,
  params: { spokes: count('Spokes per side', 5, 12, 9), core: range('Core size', 0.1, 0.35, 0.18) },
  layout:
    ({ spokes, core }) =>
    ({ distance, angle }) => {
      if (distance < core) return kick(110, 0.1, 0.6);
      const fromTop = angleBetween(angle, -Math.PI / 2) / Math.PI;
      const position = fromTop * spokes;
      const spoke = Math.min(Math.floor(position), spokes - 1);
      // Spokes get wider towards the rim, where the pixels are further apart.
      if (Math.abs(position - spoke - 0.5) > 0.2 + 0.15 * distance) return null;
      return bandZone(spoke, spokes, growing((distance - core) / (1 - core), 0.1), [50, 12_000]);
    }
});

const PETALS_PER_RING = 8;

export const roseWindow = defineZoneEffect({
  id: 'kaleidoscope',
  name: 'Rose window',
  description: 'Mirrored petals in rings, bass inside and air on the rim',
  fade: 250,
  params: { symmetry: count('Symmetry', 3, 8, 4), rings: count('Rings', 2, 4, 3) },
  layout:
    ({ symmetry, rings }) =>
    ({ distance, angle }) => {
      const segment = wrap((angle / TAU) * symmetry * 2, 1);
      const petal = Math.floor(Math.min(segment, 1 - segment) * 2 * PETALS_PER_RING);
      const ring = clamp(Math.floor(distance * rings), 0, rings - 1);
      return bandZone(
        ring * PETALS_PER_RING + Math.min(petal, PETALS_PER_RING - 1),
        rings * PETALS_PER_RING,
        growing(Math.abs(distance * rings - ring - 0.5) * 1.6, 0.2),
        [40, 14_000]
      );
    }
});

export const mirrorBars = defineZoneEffect({
  id: 'mirror-bars',
  name: 'Mirror bars',
  description: 'Dot columns mirrored around the middle row, bass left, treble right',
  fade: 250,
  params: { bars: count('Bars', 5, 25, 18) },
  layout:
    ({ bars }) =>
    ({ col, row }) => {
      const position = ((col + 0.5) * bars) / MATRIX_SIZE;
      const bar = Math.floor(position);
      const isGap = bars * 2 <= MATRIX_SIZE && position - bar > 0.6;
      return isGap ? null : bandZone(bar, bars, growing(Math.abs(row - CENTER) / EDGE));
    }
});

export const bassBloom = defineZoneEffect({
  id: 'bass-bloom',
  name: 'Bass bloom',
  description: 'A disc that swells with the kick and sub-bass; Steps makes it ring by ring',
  fade: 200,
  params: { steps: count('Steps (0 = smooth)', 0, 8, 0) },
  layout:
    ({ steps }) =>
    ({ distance }) => {
      const reach = distance ** 1.3;
      const limits = steps ? growing(Math.floor(reach * steps) / steps, 0.04) : growing(reach, 0.1);
      return { lowHz: 30, highHz: 120, ...limits };
    }
});

export const ripple = defineZoneEffect({
  id: 'ripple',
  name: 'Ripple',
  description: 'Rings of bands from the centre out; flip it to put the treble inside',
  fade: 230,
  params: { rings: count('Rings', 3, 13, 7), inside: toggle('Treble inside', false) },
  layout:
    ({ rings, inside }) =>
    ({ distance }) => {
      const ring = Math.min(Math.floor(distance * rings), rings - 1);
      return bandZone(inside ? rings - 1 - ring : ring, rings, { from: 0.25, to: 0.9 });
    }
});

export const dotEq = defineZoneEffect({
  id: 'equalizer',
  name: 'Dot EQ',
  description: 'Equaliser bars rising from the bottom edge, bass to treble',
  fade: 230,
  params: { bars: count('Bars', 3, 9, 7), gaps: toggle('Gaps between bars', true) },
  layout:
    ({ bars, gaps }) =>
    ({ col, row }) => {
      const width = MATRIX_SIZE / bars;
      const bar = Math.min(Math.floor(col / width), bars - 1);
      const inBar = col - bar * width;
      if (gaps && (inBar < 0.5 || inBar > width - 0.5)) return null;
      // Half the height of the round matrix in this column.
      const half = Math.sqrt(Math.max(0, EDGE ** 2 - (col - CENTER) ** 2));
      const height = clamp((CENTER + half - row) / Math.max(2 * half, 1));
      return bandZone(bar, bars, growing(height, 0.08), [40, 10_000]);
    }
});

export const slant = defineZoneEffect({
  id: 'diagonal',
  name: 'Slant',
  description: 'Stripes of bands at any angle, bass first',
  fade: 230,
  params: {
    angle: range('Angle', 0, 165, 45, { step: 15, format: (value) => `${value}°` }),
    bands: count('Bands', 5, 25, 13)
  },
  layout: ({ angle, bands }) => {
    const direction = (angle * Math.PI) / 180;
    return ({ col, row }) => {
      const across =
        ((col - CENTER) * Math.sin(direction) + (CENTER - row) * Math.cos(direction)) / EDGE;
      const band = clamp(Math.floor(((across + 1) / 2) * bands), 0, bands - 1);
      return bandZone(band, bands, { from: 0.1, to: 0.75 });
    };
  }
});
