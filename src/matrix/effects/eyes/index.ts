import { clamp, hash01, ringAt, soft, TAU } from '../../draw/math';
import { CENTER } from '../../lib/matrix';
import { BEAT, ENERGY } from '@/lib/audio_detection/hit_detector';
import { count, percent, range } from '../params';
import { defineEyeEffect, gaze, pupil, spin, whirl } from './eye_effect';

const curve = 1.2;
const ORBIT = 6.4;
const TAIL_DOTS = 10;

const tomoeEye = defineEyeEffect({
  id: 'tomoe',
  name: 'Tomoe eye',
  description: 'Comma marks circle the pupil and whirl forward on every beat',
  shared: { follow: BEAT, fade: 280, curve },
  eye: { rim: 0.6, iris: 0.04, dilate: 0.5, blink: 0 },
  params: {
    marks: count('Marks', 1, 6, 3),
    tail: range('Tail length', 0.3, 1.5, 0.9),
    spin: spin(0.3),
    pupil: pupil(0.45),
    gaze: gaze(0),
    orbit: percent('Orbit line', 0.35),
    whirl: whirl(0.65)
  },
  start:
    (p) =>
    ({ level, pulse, turned }) => {
      const dots = Array.from({ length: p.marks * (TAIL_DOTS + 1) }, (_, index) => {
        const t = (index % (TAIL_DOTS + 1)) / TAIL_DOTS;
        const mark = Math.floor(index / (TAIL_DOTS + 1));
        const angle = turned + (TAU * mark) / p.marks - t * p.tail * 1.6;
        const radius = ORBIT + t * 1.2;
        return {
          x: radius * Math.cos(angle),
          y: radius * Math.sin(angle),
          size: 1.55 * (0.85 + 0.3 * level) * (1 - t * 0.9) * (t === 0 ? 1 : 0.75)
        };
      });
      const markLevel = 0.55 + 0.45 * level + 0.3 * pulse;
      return {
        pattern: ({ dx, dy, distance }) =>
          dots.reduce(
            (brightest, { x, y, size }) =>
              Math.max(brightest, soft(size, Math.hypot(dx - x, dy - y)) * markLevel),
            ringAt(distance, ORBIT, 0.5) * p.orbit * (0.4 + 0.6 * level)
          )
      };
    }
});

const rippleEye = defineEyeEffect({
  id: 'ripple-eye',
  name: 'Ripple eye',
  description:
    'Rings drift out from the pupil, each lit by its own part of the music; beats push them out',
  shared: { follow: BEAT, fade: 220, curve: 1.3 },
  eye: { rim: 0.5, iris: 0.03, dilate: 0.5, blink: 0 },
  params: {
    rings: count('Rings', 3, 7, 5),
    width: range('Ring width', 0.5, 1.6, 0.9),
    flow: range('Drift', 0, 1, 0.3),
    pupil: pupil(0.4),
    gaze: gaze(0),
    push: percent('Beat ripple', 0.6, 'music')
  },
  start: (p) => {
    let drifted = 0;
    return ({ pupilRadius, pulse }, { bands, energy }) => {
      drifted = (drifted + p.flow * 0.006 * (1 + 2 * energy)) % 1;
      const gap = (CENTER - 1.4 - pupilRadius) / p.rings;
      const rings = Array.from({ length: p.rings }, (_, i) => {
        const position = i + drifted;
        const band = bands[Math.floor((position / p.rings) * bands.length)];
        // Fades in at the pupil and out at the rim.
        const fade = clamp(Math.min(position, p.rings - position) * 2);
        return {
          radius: pupilRadius + gap * (position + 0.6 + pulse * p.push * 0.45),
          level: (0.2 + 0.8 * band) * fade
        };
      });
      return {
        pattern: ({ distance }) =>
          Math.max(...rings.map(({ radius, level }) => ringAt(distance, radius, p.width) * level))
      };
    };
  }
});

const pinwheelEye = defineEyeEffect({
  id: 'pinwheel-eye',
  name: 'Pinwheel eye',
  description: 'Curved blades turn around the pupil, widen with the music and whirl on beats',
  shared: { follow: ENERGY, fade: 220, curve },
  eye: { rim: 0.5, iris: 0.04, dilate: 0.5, blink: 0 },
  params: {
    blades: count('Blades', 3, 8, 5),
    curve: range('Curve', -0.6, 0.6, 0.3),
    spin: spin(0.3),
    pupil: pupil(0.4),
    gaze: gaze(0),
    edge: percent('Blade edge', 0.45),
    whirl: whirl(0.5)
  },
  start:
    (p) =>
    ({ level, pulse, pupilRadius, turned }) => {
      const sharpness = (1.5 + 5 * p.edge) * (1.25 - 0.75 * level);
      return {
        pattern: ({ distance, angle }) => {
          if (distance <= pupilRadius + 0.5) return 0;
          const blade = (Math.cos(p.blades * (angle - p.curve * distance - turned)) + 1) / 2;
          return blade ** sharpness * (0.35 + 0.65 * level + 0.2 * pulse);
        }
      };
    }
});

const SLITS = [
  (distance: number) => soft(1, distance ** 2, 0.35),
  (distance: number) => ringAt(distance, 1, 0.35),
  () => 0
];

const slitEye = defineEyeEffect({
  id: 'slit-eye',
  name: 'Slit eye',
  description: "A cat's slit pupil narrows with loud music; it glances around and blinks on beats",
  shared: { follow: ENERGY, fade: 260, curve },
  eye: { rim: 0.5, iris: 0.08, dilate: 0.45, blink: 0.5 },
  params: {
    slit: range('Slit width', 0.2, 1, 0.6),
    gaze: gaze(0.35),
    streaks: percent('Iris streaks', 0.5)
  },
  start:
    (p) =>
    ({ level }) => {
      const halfWidth = 0.5 + 3 * p.slit * (1 - 0.7 * p.dilate * level);
      const halfHeight = CENTER * 0.8;
      return {
        pupil: ({ dx, dy }) => SLITS[p.pupilStyle](Math.hypot(dx / halfWidth, dy / halfHeight)),
        pattern: ({ distance, angle }, pupilLevel) =>
          p.streaks *
          (0.1 + 0.8 * level) *
          (0.55 + 0.45 * Math.cos(22 * angle)) *
          Math.min(distance / CENTER, 1) *
          (1 - pupilLevel)
      };
    }
});

const irisEye = defineEyeEffect({
  id: 'iris-eye',
  name: 'Iris',
  description:
    'A lifelike iris: fibres flare with the music, the pupil widens, and it glances around on beats',
  shared: { follow: ENERGY, fade: 240, curve: 1.3 },
  eye: { rim: 0.6, iris: 0.04, dilate: 0.7, blink: 0.35 },
  params: {
    fibres: count('Fibres', 8, 32, 16),
    pupil: pupil(0.5),
    gaze: gaze(0.6),
    collarette: percent('Collarette', 0.5)
  },
  start:
    (p) =>
    ({ level, pulse, pupilRadius }) => {
      const irisWidth = CENTER - 1.3 - pupilRadius;
      return {
        pattern: ({ distance, angle }) => {
          if (distance <= pupilRadius) return 0;
          const fibre =
            (0.5 + 0.5 * Math.cos(angle * p.fibres + 0.9 * Math.sin(distance * 0.45))) ** 1.6;
          const texture = 0.75 + 0.25 * hash01(Math.floor((angle / TAU + 1) * p.fibres), 3);
          const outwards = clamp((distance - pupilRadius) / irisWidth);
          const strength = Math.sin(Math.PI * (0.15 + 0.85 * outwards)) ** 0.6 || 0;
          const collarette = ringAt(distance, pupilRadius + irisWidth * 0.35, 1);
          return Math.max(
            strength * (fibre * texture * (0.25 + 0.75 * level) + 0.2 * pulse),
            collarette * p.collarette * (0.55 + 0.45 * level)
          );
        }
      };
    }
});

const hypnoEye = defineEyeEffect({
  id: 'spiral-eye',
  name: 'Hypno eye',
  description:
    'Spiral arms wind into the pupil, turning with the music and pulsing outwards on every beat',
  shared: { follow: BEAT, fade: 300, curve },
  eye: { rim: 0.5, iris: 0, dilate: 0.4, blink: 0 },
  params: {
    arms: count('Arms', 1, 4, 2),
    twist: range('Twist', 0.3, 1.5, 0.8),
    spin: spin(0.5),
    pupil: pupil(0.3),
    gaze: gaze(0),
    width: percent('Arm width', 0.5),
    whirl: whirl(0.6)
  },
  start: (p) => {
    let zoom = 0;
    return ({ level, pulse, pupilRadius, turned }, { energy }) => {
      zoom += 0.004 * (1 + energy) + 0.025 * pulse;
      const armLevel = 0.3 + 0.7 * Math.max(level, energy * 0.6) + 0.15 * pulse;
      return {
        pattern: ({ distance, angle }) => {
          const winding = p.twist * 6.6 * Math.log(1 + distance) - zoom * TAU;
          const arm = 0.5 + 0.5 * Math.cos(p.arms * (angle - turned) + winding);
          return arm ** (5 - 4 * p.width) * armLevel * Math.min(1, distance / (pupilRadius + 1));
        }
      };
    };
  }
});

export const EYES = [tomoeEye, rippleEye, pinwheelEye, slitEye, irisEye, hypnoEye];
