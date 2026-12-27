import type { Field } from '../../draw/field';
import { clamp, hash01, sampleAt, Spring, TAU } from '../../draw/math';
import { drawWireframe, SOLIDS } from '../../draw/solid';
import { CENTER, MATRIX_SIZE, PIXEL_COUNT } from '../../lib/matrix';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import type { MusicPulse } from '../../sync/music_pulse';
import { defineEffect } from '../effect';
import { choice, count, percent, range, toggle } from '../params';

const curve = 1.1;
const TRACE_STEPS = MATRIX_SIZE * 2;
const [RING, MIRROR] = [1, 2];

export const oscilloscope = defineEffect({
  id: 'oscilloscope',
  name: 'Oscilloscope',
  description:
    'The sound itself as a glowing trace, like an old scope: a line, a ring or mirrored, with an afterglow',
  shared: { follow: BEAT, fade: 200, curve },
  params: {
    style: choice('Style', ['Line', 'Ring', 'Mirror']),
    width: range('Trace width', 0.8, 2.5, 1.2),
    afterglow: percent('Afterglow', 0.6, 'shape', [0, 0.9]),
    gain: range('Height', 0.3, 1.5, 1)
  },
  start: (p) => {
    const lastPicture = new Float32Array(PIXEL_COUNT);
    let loudest = 0.05;
    return ({ wave, energy, pulse }, field) => {
      loudest = wave.reduce(
        (top, sample) => Math.max(top, Math.abs(sample)),
        Math.max(0.02, loudest * 0.996)
      );
      const kept = clamp(p.afterglow + 0.08 * (1 - energy), 0, 0.95);
      field.paint(({ col, row }) => lastPicture[row * MATRIX_SIZE + col] * kept);

      const points = Array.from({ length: TRACE_STEPS + 1 }, (_, i): [number, number] => {
        const t = i / TRACE_STEPS;
        const sample = wave[Math.floor(t * (wave.length - 1))];
        const height = clamp((sample * p.gain) / loudest, -1.2, 1.2);
        if (p.style !== RING) return [t * (MATRIX_SIZE - 1), CENTER - height * CENTER * 0.7];
        const radius = CENTER * (0.55 + 0.3 * height);
        return [CENTER + Math.cos(t * TAU) * radius, CENTER + Math.sin(t * TAU) * radius];
      });
      const level = 0.3 + 0.7 * Math.max(pulse, energy * 0.6);
      field.path(points, level, p.width);
      if (p.style === MIRROR) {
        field.path(
          points.map(([x, y]) => [x, 2 * CENTER - y]),
          level * 0.7,
          p.width
        );
      }
      lastPicture.set(field.levels);
    };
  }
});

const SOLID_LIST = Object.values(SOLIDS);

export const wireframe = defineEffect({
  id: 'wireframe',
  name: 'Wireframe',
  description:
    'A glowing 3D shape turning in space: beats knock it into a spin and bass makes it grow',
  shared: { follow: BEAT, fade: 240, curve },
  params: {
    shape: choice('Shape', Object.keys(SOLIDS)),
    spin: range('Spin', 0, 1.5, 0.6),
    width: range('Edge width', 0.8, 2, 1.1),
    knock: percent('Knock on beats', 0.6, 'music')
  },
  start: (p) => {
    const knock = new Spring(0, 0, 0.9);
    let yaw = 0;
    return ({ hit, energy, bass, pulse }, field) => {
      if (hit) knock.kick(0.12 * p.knock);
      knock.step();
      yaw += p.spin * (0.01 + 0.03 * energy) + knock.speed;
      drawWireframe(field, SOLID_LIST[p.shape], {
        yaw,
        pitch: 0.4 + 0.25 * Math.sin(yaw * 0.37),
        roll: 0.1 * Math.sin(yaw * 0.21),
        scale: 6.3 * (1 + 0.15 * bass + 0.08 * pulse),
        level: 0.5 + 0.5 * pulse,
        width: p.width
      });
    };
  }
});

const SCREEN = { left: 4, right: 20, top: 5, bottom: 19 };
const SCREEN_WIDTH = SCREEN.right - SCREEN.left;
const SCREEN_HEIGHT = SCREEN.bottom - SCREEN.top;
const SWITCH_FRAMES = 6;

type Channel = (music: MusicPulse, field: Field) => void;

const paintScreen = (field: Field, levelAt: (x: number, y: number) => number) =>
  field.area(CENTER, CENTER, CENTER, (x, y) =>
    x > SCREEN.left && x < SCREEN.right && y > SCREEN.top && y < SCREEN.bottom ? levelAt(x, y) : 0
  );

const testBars: Channel = ({ bands, pulse }, field) =>
  paintScreen(
    field,
    (x) => 0.15 + 0.6 * sampleAt(bands, (x - SCREEN.left) / SCREEN_WIDTH) * (0.6 + 0.4 * pulse)
  );

function createBouncingBall(): Channel {
  const floor = SCREEN_HEIGHT - 2;
  let [y, speed] = [0, 0];
  return ({ hit, energy, pulse, frame }, field) => {
    speed += 0.06;
    y += speed;
    if (y > floor) [y, speed] = [floor, -speed * 0.8];
    if (hit) speed = -0.9 - 0.6 * energy;
    y = Math.max(y, 0);
    const x = SCREEN.left + 2 + ((frame * 0.15) % (SCREEN_WIDTH - 4));
    field.dot(x, SCREEN.top + 1 + y, 1.1, 0.6 + 0.4 * pulse);
  };
}

const waveform: Channel = ({ wave, pulse }, field) =>
  field.path(
    Array.from({ length: 25 }, (_, i) => [
      SCREEN.left + 1 + (i * (SCREEN_WIDTH - 2)) / 24,
      CENTER + wave[Math.floor((i * (wave.length - 1)) / 24)] * SCREEN_HEIGHT * 0.45
    ]),
    0.5 + 0.5 * pulse
  );

const noSignal: Channel = ({ energy, pulse, frame }, field) =>
  paintScreen(field, (x, y) =>
    hash01(x * 29 + y, frame, 17) < 0.3 + 0.4 * energy ? 0.2 + 0.6 * pulse : 0
  );

export const channelSurf = defineEffect({
  id: 'channel-surf',
  name: 'Channel surf',
  description:
    'An old CRT flicking through channels on the beat: test bars, a bouncing ball, a waveform and snow, with scanlines',
  shared: { follow: BEAT, fade: 240, curve },
  params: {
    every: choice('Change every', ['1 beat', '2 beats', '4 beats', '8 beats'], 2),
    snow: percent('Snow', 0.3),
    scanlines: toggle('Scanlines', true)
  },
  start: (p) => {
    const channels = [testBars, createBouncingBall(), waveform, noSignal];
    let current = 0;
    let switching = 0;
    return (music, field) => {
      if (music.hit && music.beats % 2 ** p.every === 0) {
        current = (current + 1) % channels.length;
        switching = SWITCH_FRAMES;
      }
      field.outline(SCREEN.left, SCREEN.top, SCREEN.right, SCREEN.bottom, 0.3);
      if (switching > 0) {
        const half = (SCREEN_WIDTH * --switching) / SWITCH_FRAMES / 2;
        field.line(CENTER - half, CENTER, CENTER + half, CENTER, 1, 1.2);
        return;
      }
      channels[current](music, field);
      paintScreen(field, (x, y) => (hash01(x * 13 + y, music.frame, 23) < p.snow * 0.25 ? 0.3 : 0));
      if (p.scanlines) {
        for (let y = SCREEN.top + 2; y < SCREEN.bottom; y += 2) {
          for (let x = SCREEN.left + 1; x < SCREEN.right; x++)
            field.set(x, y, field.get(x, y) * 0.55);
        }
      }
    };
  }
});

const SHAPE_SIZE = 2.6;
const drawShape = [
  (field: Field, x: number, y: number, level: number) =>
    field.outline(x - SHAPE_SIZE, y - SHAPE_SIZE, x + SHAPE_SIZE, y + SHAPE_SIZE, level),
  (field: Field, x: number, y: number, level: number) => field.ring(x, y, SHAPE_SIZE, level),
  (field: Field, x: number, y: number, level: number) =>
    field.path(
      [
        [x, y - SHAPE_SIZE],
        [x + SHAPE_SIZE, y],
        [x, y + SHAPE_SIZE],
        [x - SHAPE_SIZE, y],
        [x, y - SHAPE_SIZE]
      ],
      level
    )
];

export const screensaver = defineEffect({
  id: 'screensaver',
  name: 'Screensaver',
  description:
    'A shape drifting round an old screen with a trail behind it: faster with the music, flashing when it bounces off the edge',
  shared: { follow: BEAT, fade: 260, curve },
  params: {
    shape: choice('Shape', ['Box', 'Ring', 'Diamond']),
    trail: count('Trail', 0, 8, 4),
    speed: range('Speed', 0.3, 2, 1)
  },
  start: (p) => {
    const reach = CENTER - SHAPE_SIZE - 1.2;
    let [x, y] = [-3, 2];
    let [vx, vy] = [0.71, -0.7];
    let past: [x: number, y: number][] = [];
    let flash = 0;
    return ({ energy, pulse, frame }, field) => {
      const step = p.speed * (0.12 + 0.25 * energy + 0.5 * pulse);
      x += vx * step;
      y += vy * step;
      const distance = Math.hypot(x, y);
      if (distance > reach) {
        const [nx, ny] = [x / distance, y / distance];
        const outwards = vx * nx + vy * ny;
        [vx, vy] = [vx - 2 * outwards * nx, vy - 2 * outwards * ny];
        [x, y] = [nx * reach, ny * reach];
        flash = 1;
      }
      if (frame % 3 === 0) past = [[x, y] as [number, number], ...past].slice(0, p.trail);
      const draw = (dx: number, dy: number, level: number) =>
        drawShape[p.shape](field, CENTER + dx, CENTER + dy, level);
      past.forEach(([px, py], i) => draw(px, py, 0.4 * (1 - (i + 1) / (p.trail + 1))));
      draw(x, y, 0.5 + 0.5 * Math.max(pulse, flash));
      flash *= 0.85;
    };
  }
});
