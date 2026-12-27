import { clamp, hash01, soft, Spring } from '../../draw/math';
import { Particles } from '../../draw/particles';
import { shadeOfBall } from '../../draw/paths';
import { CENTER, FPS, MATRIX_SIZE } from '../../lib/matrix';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import { defineEffect } from '../effect';
import { createGlances } from '../glances';
import { choice, percent, toggle } from '../params';
import { createBlinking, drawEye, type EyeShape } from './eyes';

/** How far a point is inside the creature: 0 on its outline, negative outside. */
const CREATURES: Record<string, (dx: number, dy: number, frame: number) => number> = {
  Blob: (dx, dy) => 1 - Math.hypot(dx, dy * 1.1),
  Ghost: (dx, dy, frame) => {
    if (dy < 0) return 1 - Math.hypot(dx, dy);
    const hem = 0.75 + 0.15 * Math.sin(dx * 9 + frame * 0.2);
    return 1 - Math.abs(dx) - Math.max(0, dy - hem) * 4;
  },
  Sprout: (dx, dy) =>
    Math.max(1 - Math.hypot(dx, dy), soft(0.25, Math.hypot(dx - 0.25, dy + 1.35), 0.5) - 1)
};
const SPROUT = 2;
const [BOUNCE, SWAY, HOP, WIGGLE] = [1, 2, 3, 4];

export const pixelPet = defineEffect({
  id: 'pixel-pet',
  name: 'Pixel pet',
  description:
    'A little creature that dances a new move every bar, jumps on hits and dozes off when it goes quiet',
  shared: { follow: BEAT, fade: 240 },
  params: {
    creature: choice('Creature', Object.keys(CREATURES)),
    moves: choice('Moves', ['Mix', 'Bounce', 'Sway', 'Hop', 'Wiggle']),
    size: percent('Size', 0.85, 'shape', [0.6, 1]),
    blink: toggle('Blink', true)
  },
  start: (p) => {
    const insideOf = Object.values(CREATURES)[p.creature];
    const squash = new Spring(1, 0.18, 0.7);
    const hop = new Spring(0, 0.1, 0.8);
    const glance = createGlances({ reach: 1, minHold: 40, seed: 3 });
    const blink = createBlinking(6);
    let quietFrames = 0;
    return (music, field) => {
      const { hit, clock, phase, energy, pulse, frame } = music;
      const move = p.moves || 1 + ((Math.floor(clock / 4) + 1) % 4);
      if (hit) {
        squash.kick(-0.1);
        if (move === HOP) hop.kick(-1.6);
      }
      squash.step();
      hop.step();
      quietFrames = energy < 0.04 ? quietFrames + 1 : 0;
      const isAsleep = quietFrames > 2 * FPS;

      const swing = Math.sin((clock + phase) * Math.PI);
      const groove = Math.max(pulse, energy * 0.5);
      const cx = CENTER + (move === SWAY ? swing * 3 * groove : 0);
      const cy = CENTER + 2 + hop.value - (move === BOUNCE ? Math.abs(swing) * 2.5 * groove : 0);
      const stretch = clamp(squash.value * (move === WIGGLE ? 1 + 0.1 * swing : 1), 0.8, 1.2);
      const [rx, ry] = [(7 * p.size) / stretch, 7 * p.size * stretch];

      field.area(cx, cy, Math.max(rx, ry) + 3, (x, y) => {
        const inside = insideOf((x - cx) / rx, (y - cy) / ry, frame);
        if (inside < 0) return 0;
        return inside < 0.18 ? 0.45 + 0.55 * pulse : 0.06 + 0.2 * pulse;
      });
      if (p.creature === SPROUT) field.line(cx, cy - ry, cx + 0.6, cy - ry - 1.6, 0.7);

      const [lookX, lookY] = glance(music);
      const blinking = blink(music);
      const closed = isAsleep ? 1 : p.blink ? blinking : 0;
      for (const side of [-1, 1]) {
        const [x, y] = [cx + side * rx * 0.38 + lookX, cy - ry * 0.15 + lookY];
        drawEye(field, { x, y, radius: 1.4, shape: 'Dot', closed });
      }
      for (let i = 0; isAsleep && i < 3; i++) {
        const rise = (frame / 50 + i / 3) % 1;
        field.dot(cx + rx * 0.8 + rise * 3, cy - ry - rise * 4, 0.5, 0.6 * (1 - rise));
      }
    };
  }
});

const [HYPED, PARANOID] = [1, 2];

export const emojiFace = defineEffect({
  id: 'emoji-face',
  name: 'Emoji face',
  description:
    'A face that feels the music: it bops on beats, glances around, winks, sings with the bass and gets star eyes on a drop',
  shared: { follow: BEAT, fade: 240 },
  params: {
    mood: choice('Mood', ['Chill', 'Hyped', 'Paranoid'], HYPED),
    eyes: choice('Eyes', ['Auto', 'Dot', 'Heart', 'Star']),
    wink: toggle('Wink on beats', true, 'music'),
    sing: percent('Sings with the bass', 0.6, 'music')
  },
  start: (p) => {
    const isParanoid = p.mood === PARANOID;
    const chosenEyes = [undefined, 'Dot', 'Heart', 'Star'][p.eyes] as EyeShape | undefined;
    const bop = new Spring(0, 0.15, 0.75);
    const glance = createGlances({
      reach: 1.3,
      minHold: isParanoid ? 8 : 45,
      maxHold: isParanoid ? 50 : 240,
      seed: 5
    });
    const blink = createBlinking(8);
    let starryFrames = 0;
    return (music, field) => {
      const { hit, pulse, energy, treble, bass, frame, clock, phase } = music;
      if (hit) bop.kick(p.mood === HYPED ? -0.9 : -0.4);
      starryFrames = pulse > 0.9 && energy > 0.7 ? FPS : Math.max(0, starryFrames - 1);
      const cx = CENTER + (isParanoid ? (hash01(frame, 9) - 0.5) * treble : 0);
      const cy = CENTER + bop.step();
      field.ring(cx, cy, CENTER - 0.6, 0.45 + 0.55 * pulse, 1.2);

      const [lookX, lookY] = glance(music);
      const shape = chosenEyes ?? (starryFrames > 0 ? 'Star' : 'Dot');
      const radius = shape === 'Dot' ? 1.3 : 2.2;
      const closed = blink(music);
      const isWinking = p.wink && clock % 4 === 3 && phase < 0.3;
      for (const side of [-1, 1]) {
        const [x, y] = [cx + side * 4.2 + lookX, cy - 3 + lookY];
        drawEye(field, { x, y, radius, shape, closed: isWinking && side === 1 ? 1 : closed });
      }

      const mouthY = cy + 4;
      const open = p.sing * bass;
      if (open > 0.3) {
        field.area(CENTER, mouthY, 4, (x, y) => {
          const distance = Math.hypot((x - CENTER) / 3, (y - mouthY) / (1 + 2 * open));
          return 0.8 * soft(1, distance, 0.4);
        });
      } else {
        for (let i = 0; i <= 12; i++) {
          const angle = Math.PI * (0.15 + (0.7 * i) / 12);
          const [x, y] = [CENTER + Math.cos(angle) * 4.5, mouthY - 2.5 + Math.sin(angle) * 3];
          field.dot(x, y, 0.45, 0.7 + 0.3 * pulse, 0.6);
        }
      }
    };
  }
});

const SLIME_FLOOR = MATRIX_SIZE - 4;

export const slime = defineEffect({
  id: 'slime',
  name: 'Slime',
  description:
    'A wobbly jelly blob: it squashes on the bass, sloshes about and splashes droplets on hits that fall back in',
  shared: { follow: BEAT, fade: 260, curve: 1.2 },
  params: {
    wobble: percent('Wobbliness', 0.6),
    size: percent('Size', 0.85, 'shape', [0.6, 1]),
    eyes: toggle('Eyes', true),
    splash: percent('Droplets', 0.6, 'music')
  },
  start: (p) => {
    const waves = [0, 1, 2].map((i) => new Spring(0, 0.06 + 0.03 * i, 0.9));
    const squash = new Spring(1, 0.12, 0.8);
    const drops = new Particles(24);
    const blink = createBlinking(8);
    const radius = 8 * p.size;
    return (music, field) => {
      const { hit, beats, bass, energy, pulse, frame } = music;
      if (hit) {
        squash.kick(-0.15 - 0.15 * bass);
        waves.forEach((wave, i) => wave.kick(0.08 * p.wobble * ((beats + i) % 2 === 0 ? 1 : -1)));
        for (let i = 0; i < Math.floor(6 * p.splash); i++) {
          const angle = -Math.PI / 2 + (hash01(beats, i) - 0.5) * 1.6;
          const speed = 0.35 + 0.25 * hash01(i, beats);
          const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
          drops.add({ x: CENTER + dx * 4, y: CENTER - 1, vx: dx * speed, vy: dy * speed });
        }
      }
      waves.forEach((wave) => wave.step());
      const height = squash.step();
      drops.step({ ageing: 0.012, gravity: 0.03, drag: 0.99 });

      const cx = CENTER + Math.sin(frame * 0.02) * 0.8 * energy;
      field.area(cx, SLIME_FLOOR - radius, radius * 1.6, (x, y) => {
        const dx = (x - cx) / height / radius;
        const dy = (y - SLIME_FLOOR) / (radius * height);
        if (dy > 0.05) return 0;
        const angle = Math.atan2(dy, dx);
        const edge = waves.reduce(
          (sum, { value }, i) => sum + value * Math.cos((i + 2) * angle + frame * 0.05),
          1
        );
        const shine = shadeOfBall(dx, dy + 0.5, 1, -0.5, -0.6);
        return soft(1, Math.hypot(dx, dy) / edge, 0.12) * (0.3 + 0.5 * shine + 0.2 * pulse);
      });
      for (const drop of drops.alive) {
        const hasLanded = drop.vy > 0 && drop.y > SLIME_FLOOR - radius * height * 0.8;
        if (hasLanded) drop.life = 0;
        else field.dot(drop.x, drop.y, 0.5, 0.9);
      }

      if (!p.eyes) return;
      const closed = blink(music);
      const open = 1 - closed * 0.8;
      for (const side of [-1, 1]) {
        const [eyeX, eyeY] = [cx + side * radius * 0.32, SLIME_FLOOR - radius * height * 0.55];
        const [left, top] = [Math.trunc(eyeX - 1), Math.trunc(eyeY - 1)];
        for (let y = top; y <= top + 2; y++) {
          for (let x = left; x <= left + 2; x++) {
            if (Math.hypot(x - eyeX, (y - eyeY) / open) < 1.2) field.set(x, y, 0.05);
          }
        }
        if (closed < 0.5) field.put(Math.trunc(eyeX - 0.5), Math.trunc(eyeY - 0.6), 0.9);
      }
    };
  }
});
