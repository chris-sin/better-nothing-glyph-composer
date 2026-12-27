import { angleBetween, hash01, sampleAt, soft, TAU } from '../../draw/math';
import { type PathName, PATHS } from '../../draw/paths';
import { CENTER, MATRIX_SIZE } from '../../lib/matrix';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import { defineEffect } from '../effect';
import { choice, count, percent, toggle } from '../params';
import { createSkyline } from './skyline';

const LAST = MATRIX_SIZE - 1;
const curve = 1.1;

export const searchlights = defineEffect({
  id: 'searchlights',
  name: 'Searchlights',
  description:
    'Beams sweep the night sky over a dark skyline, crossing as they go, flaring on the beat and fanning wide with the bass',
  shared: { follow: BEAT, fade: 300, curve },
  params: {
    beams: count('Beams', 1, 4, 2),
    sweep: percent('Sweep', 0.6, 'shape', [0.2, 1]),
    skyline: toggle('Skyline', true)
  },
  start: (p) => {
    const drawCity = createSkyline(2.6, 3);
    const ground = LAST - 3;
    let time = 0;
    return (music, field) => {
      const { energy, bass, pulse } = music;
      time += 0.004 + 0.012 * energy + 0.02 * pulse;
      const halfAngle = 0.05 + 0.1 * bass + 0.04 * pulse;
      for (let beam = 0; beam < p.beams; beam++) {
        const x0 = p.beams === 1 ? CENTER : 5 + (15 * beam) / (p.beams - 1);
        const aim = -Math.PI / 2 + p.sweep * 1.1 * Math.sin(TAU * time + beam * 2.1);
        field.area(CENTER, CENTER, MATRIX_SIZE, (x, y) => {
          if (y >= ground) return 0;
          const off = angleBetween(Math.atan2(y - ground, x - x0), aim);
          const fade = 1 - Math.hypot(x - x0, y - ground) / (MATRIX_SIZE * 1.1);
          return (0.25 + 0.5 * pulse) * fade * soft(halfAngle, off, 0.05);
        });
        field.dot(x0, ground, 1, 0.5 + 0.5 * pulse);
      }
      if (!p.skyline) return;
      drawCity(field, music, {
        ground: ground + 2,
        tallest: 6,
        reaction: 0.6,
        body: 0.06,
        windows: 0.25 + 0.35 * pulse,
        roof: 0.3
      });
    };
  }
});

const HOUSE = { left: 5, right: 19, top: 6, bottom: 22, floors: 7 };

export const apartments = defineEffect({
  id: 'apartments',
  name: 'Apartments',
  description:
    'A block of flats at night: each column of windows is a part of the music, lighting floor by floor, with TVs flickering and a beacon on the roof',
  shared: { follow: BEAT, fade: 240, curve: 1.15 },
  params: {
    columns: count('Columns', 4, 8, 6),
    tv: toggle('TV flicker', true, 'music'),
    beacon: toggle('Roof beacon', true)
  },
  start: (p) => {
    const { left, right, top, bottom, floors } = HOUSE;
    const levels = Array<number>(p.columns).fill(0);
    return ({ bands, treble, pulse, frame }, field) => {
      field.path(
        [
          [left, bottom],
          [left, top],
          [right, top],
          [right, bottom]
        ],
        0.3
      );
      levels.forEach((level, column) => {
        const position = column / (p.columns - 1);
        levels[column] += (sampleAt(bands, position) - level) * 0.4;
        const x = Math.floor(left + 2 + position * (right - left - 4));
        const lit = (0.15 + 0.85 * levels[column]) * (0.6 + 0.4 * pulse) * floors;
        for (let floor = 0; floor < floors; floor++) {
          const hasTv =
            p.tv && hash01(column * 31 + floor, Math.floor(frame / 5), 9) < 0.12 + 0.3 * treble;
          const window = () => {
            if (floor < lit) return floor + 1 >= lit ? 0.7 + 0.3 * pulse : 0.6;
            return hasTv ? 0.35 : 0.08;
          };
          field.put(x, bottom - 2 - floor * 2, window());
        }
      });
      if (!p.beacon) return;
      field.line(CENTER, top, CENTER, top - 3, 0.3);
      field.dot(CENTER, top - 3.5, 0.8, 0.15 + 0.85 * pulse);
    };
  }
});

const BRACE_HEIGHT = 2.5;
const RING_REACH = 20;

export const radioTower = defineEffect({
  id: 'radio-tower',
  name: 'Radio tower',
  description:
    'A lattice mast on a hill sends rings out into the night on every hit, its beacon blinking with the beat',
  shared: { follow: BEAT, fade: 280, curve },
  params: {
    rings: count('Rings', 2, 6, 4),
    height: percent('Height', 0.8, 'shape', [0.5, 1]),
    hill: toggle('Hill', true)
  },
  start: (p) => {
    const ground = LAST - 4;
    const top = ground - 15 * p.height;
    const legAt = (y: number) => 0.4 + (2.4 * (y - top)) / (ground - top);
    let radii: number[] = [];
    return ({ hit, pulse }, field) => {
      if (p.hill) field.ring(CENTER, ground + 19, 19.5, 0.3);
      for (const side of [-1, 1]) {
        field.line(
          CENTER + side * legAt(ground),
          ground,
          CENTER + side * 0.4,
          top,
          0.3 + 0.25 * pulse
        );
      }
      for (let y = ground, side = 1; y - BRACE_HEIGHT > top; y -= BRACE_HEIGHT, side = -side) {
        const above = y - BRACE_HEIGHT;
        field.line(CENTER - side * legAt(y), y, CENTER + side * legAt(above), above, 0.25);
      }
      if (hit && radii.length < p.rings) radii.push(1);
      radii = radii.map((radius) => radius + 0.04 + 0.22 * pulse).filter((r) => r < RING_REACH);
      for (const radius of radii) {
        field.ring(CENTER, top, radius, (0.3 + 0.6 * pulse) * (1 - radius / RING_REACH));
      }
      field.dot(CENTER, top - 0.5, 1, 0.2 + 0.8 * pulse);
    };
  }
});

const SIGNS: PathName[] = ['Heart', 'Star', 'Circle', 'Infinity'];
const SEGMENTS = 12;
const STEPS_PER_SEGMENT = 10;

export const neonSign = defineEffect({
  id: 'neon-sign',
  name: 'Neon sign',
  description:
    'A buzzing neon tube that flickers in the quiet and blazes on the beat; a second tube inside it follows the bass',
  shared: { follow: BEAT, fade: 260, curve },
  params: {
    shape: choice('Shape', SIGNS),
    flicker: percent('Flicker', 0.5),
    inner: toggle('Inner tube', true)
  },
  start: (p) => {
    const segments = Array.from({ length: SEGMENTS }, (_, segment) =>
      Array.from({ length: STEPS_PER_SEGMENT + 1 }, (_, step) =>
        PATHS[SIGNS[p.shape]]((segment * STEPS_PER_SEGMENT + step) / (SEGMENTS * STEPS_PER_SEGMENT))
      )
    );
    return ({ energy, bass, pulse, frame }, field) => {
      const drawSegment = (segment: number, scale: number, level: number) =>
        field.path(
          segments[segment].map(([x, y]) => [CENTER + x * scale, CENTER + y * scale]),
          level,
          1.1
        );
      const flicker = (1 - energy) * p.flicker * 0.45;
      segments.forEach((_, segment) => {
        const isLit = hash01(segment, Math.floor(frame / 4), 21) >= flicker;
        if (isLit) drawSegment(segment, 10, 0.4 + 0.6 * pulse);
        if (p.inner) drawSegment(segment, 5.5 * (0.85 + 0.25 * bass), 0.2 + 0.6 * bass);
      });
    };
  }
});
