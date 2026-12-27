import { clamp, wrap } from '../../draw/math';
import { type PathName, PATHS } from '../../draw/paths';
import { CENTER } from '../../lib/matrix';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import { defineEffect } from '../effect';
import { choice, count, percent, range, toggle } from '../params';

const PATH_NAMES = Object.keys(PATHS) as PathName[];
const TRAIL_DOTS = 40;

export const trace = defineEffect({
  id: 'trace',
  name: 'Trace',
  description:
    'Comets run along a shape, an infinity, a heart or a star, in time with the beat; louder music, longer trails',
  shared: { follow: BEAT, fade: 240, curve: 1.1 },
  params: {
    path: choice('Path', PATH_NAMES),
    comets: count('Comets', 1, 3, 2),
    trail: percent('Trail', 0.25, 'shape', [0.1, 0.5]),
    outline: toggle('Show the path', true)
  },
  start: (p) => {
    const pointAt = (t: number) =>
      PATHS[PATH_NAMES[p.path]](t).map((at) => CENTER + at * CENTER * 0.82);
    const outline = Array.from({ length: 120 }, (_, i) => pointAt(i / 120).map(Math.trunc));
    return ({ clock, phase, energy, pulse }, field) => {
      if (p.outline) for (const [x, y] of outline) field.put(x, y, 0.1 + 0.1 * pulse);
      const lapsPerBar = (clock + phase) / 4;
      const trail = p.trail * (0.5 + energy);
      for (let comet = 0; comet < p.comets; comet++) {
        for (let i = 0; i <= TRAIL_DOTS; i++) {
          const t = lapsPerBar + comet / p.comets - (trail * i) / TRAIL_DOTS;
          const [x, y] = pointAt(wrap(t, 1));
          const level = (1 - i / (TRAIL_DOTS + 1)) ** 2 * (0.55 + 0.45 * pulse);
          field.dot(x, y, i === 0 ? 0.9 : 0.55, level);
        }
      }
    };
  }
});

const [MOIRE, ZEBRA] = [0, 1];

export const opArt = defineEffect({
  id: 'op-art',
  name: 'Op art',
  description:
    'Hypnotic lines that shimmer as they move: moiré, zebra stripes or a tunnel, bent by the bass and turning in tempo',
  shared: { follow: BEAT, fade: 240, curve: 1.2 },
  params: {
    pattern: choice('Pattern', ['Moiré', 'Zebra', 'Tunnel']),
    density: range('Line density', 0.5, 1.5, 1),
    bend: percent('Bend on bass', 0.6, 'music')
  },
  start: (p) => {
    const density = p.density * 1.2;
    return ({ clock, phase, bass, pulse }, field) => {
      const turn = (clock + phase) * 0.12;
      const bend = p.bend * bass * 2.5;
      field.paint(({ col, row, distance, angle }) => {
        const [x, y] = [col - CENTER, row - CENTER];
        const wave = () => {
          if (p.pattern === MOIRE) {
            const turnedX = x * Math.cos(turn) + y * Math.sin(turn);
            const still = Math.sin(x * density * 1.4);
            return still * Math.sin(turnedX * density * 1.4 + bend * 0.5);
          }
          if (p.pattern === ZEBRA) {
            const bent = x + Math.sin(y * 0.35 + turn * 3) * (1.5 + bend);
            return Math.sin(bent * density * 1.3 + turn * 4);
          }
          return Math.sin(Math.log(distance + 0.5) * 6 * density - turn * 8 + angle * (1 + bend));
        };
        return clamp((wave() + 0.2) * 2.5) * (0.45 + 0.55 * pulse);
      });
    };
  }
});

export const balance = defineEffect({
  id: 'balance',
  name: 'Balance',
  description:
    'Two swirling halves where the bass and the treble fight for room: a bass-heavy song grows one side, bright parts the other',
  shared: { follow: BEAT, fade: 260, curve: 1.1 },
  params: {
    swing: percent('How far it swings', 0.7),
    spin: range('Spin', 0, 1, 0.4),
    dots: toggle('Dots', true)
  },
  start: (p) => {
    const radius = CENTER - 0.5;
    let [angle, lean, push] = [0, 0, 0];
    return ({ hit, energy, bass, treble, pulse }, field) => {
      push = push * 0.9 + (hit ? 0.08 : 0);
      angle += p.spin * (0.01 + 0.03 * energy + push);
      lean += ((bass - treble) * p.swing * 0.6 - lean) * (0.02 + 0.1 * pulse);
      const lightHead = (radius / 2) * (1 + lean);
      const darkHead = radius - lightHead;
      field.paint((pixel) => {
        if (pixel.distance > radius + 0.5) return 0;
        const x = pixel.distance * Math.cos(pixel.angle - angle);
        const y = pixel.distance * Math.sin(pixel.angle - angle);
        const toLightHead = Math.hypot(x, y + darkHead);
        const toDarkHead = Math.hypot(x, y - lightHead);
        const isLight = toLightHead < lightHead || (toDarkHead >= darkHead && x > 0);
        const isDot = toLightHead < lightHead * 0.28 || toDarkHead < darkHead * 0.28;
        return isLight !== (Boolean(p.dots) && isDot) ? 0.15 + 0.85 * pulse : 0.04;
      });
      field.ring(CENTER, CENTER, radius, 0.3 + 0.3 * pulse, 0.9);
    };
  }
});
