import type { Field } from '../../draw/field';
import { clamp, easeOut, hash01, TAU } from '../../draw/math';
import { Particles } from '../../draw/particles';
import { CENTER, MATRIX_SIZE, PIXEL_COUNT } from '../../lib/matrix';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import type { MusicPulse } from '../../sync/music_pulse';
import { defineEffect } from '../effect';
import { choice, count, percent, toggle } from '../params';

const shared = { follow: BEAT, fade: 260, curve: 1.1 };
const [RING, WILLOW] = [1, 2];

export const rockets = defineEffect({
  id: 'fireworks',
  name: 'Fireworks 1',
  description:
    'Every beat launches a firework: louder beats fly higher and burst bigger, and the treble makes the sparks crackle',
  shared,
  params: {
    burst: choice('Burst', ['Peony', 'Ring', 'Willow']),
    sparks: count('Sparks', 8, 24, 18),
    trail: percent('Trail', 0.5)
  },
  start: (p) => {
    const rising = new Particles(6);
    const sparks = new Particles(80);
    const lastPicture = new Float32Array(PIXEL_COUNT);
    const movement =
      p.burst === WILLOW
        ? { ageing: 0.012, gravity: 0.012, drag: 0.95 }
        : { ageing: 0.022, gravity: 0.006, drag: 0.93 };
    return ({ hit, beats, frame, energy, treble, pulse }, field) => {
      if (hit || frame === 0) {
        const x = CENTER + (hash01(beats, 31) - 0.5) * 12;
        const vy = -(0.42 + 0.22 * Math.max(energy, 0.4));
        rising.add({ x, y: MATRIX_SIZE - 1, vx: (CENTER - x) * 0.01, vy, seed: beats });
      }
      rising.step({ ageing: 0, gravity: 0.012 });
      for (const rocket of rising.alive.filter(({ vy }) => vy >= -0.02)) {
        for (let i = 0; i < p.sparks; i++) {
          const angle = (TAU * i) / p.sparks + hash01(rocket.seed, i) * 0.3;
          const speed = p.burst === RING ? 0.32 : 0.12 + 0.22 * hash01(i, rocket.seed);
          const [vx, vy] = [Math.cos(angle) * speed, Math.sin(angle) * speed];
          sparks.add({ x: rocket.x, y: rocket.y, vx, vy });
        }
        rocket.life = 0;
      }
      sparks.step(movement);

      const kept = 0.6 + 0.35 * p.trail;
      field.paint(({ col, row }) => lastPicture[row * MATRIX_SIZE + col] * kept);
      for (const { x, y } of rising.alive) field.dot(x, y, 0.5, 0.8);
      for (const { x, y, life, slot } of sparks.alive) {
        const crackle = hash01(slot, frame) < 0.3 * treble ? 0.4 : 1;
        field.dot(x, y, 0.6, life ** 0.7 * crackle * (0.6 + 0.4 * pulse));
      }
      lastPicture.set(field.levels);
    };
  }
});

interface Burst {
  x: number;
  y: number;
  reach: number;
  rays: number;
  /** Direction of the first ray. */
  angle: number;
  seed: number;
  /** Frames since the burst; negative while it waits. */
  age: number;
  lifetime: number;
}

/** Sparks that shoot out, slow down, sink and go out, each with a tail. */
function drawBurst(field: Field, burst: Burst, trail: number, treble: number): void {
  const { x, y, reach, rays, angle: firstAngle, seed, age, lifetime } = burst;
  const progress = age / lifetime;
  const distance = reach * easeOut(progress / 0.55);
  const fade = clamp((1 - progress) / 0.4);
  const sink = reach * 0.25 * progress ** 3;
  const tail = Math.round(0.7 * trail * reach * (1 - progress));
  for (let ray = 0; ray < rays; ray++) {
    const angle = firstAngle + (TAU * ray) / rays;
    const isOut =
      age > lifetime / 2 && hash01(ray + seed, Math.floor(age / 4)) < 0.25 + 0.35 * treble;
    for (let i = isOut ? 1 : 0; i <= Math.min(tail, distance); i++) {
      field.put(
        Math.round(x + Math.cos(angle) * (distance - i)),
        Math.round(y + Math.sin(angle) * (distance - i) + sink),
        i === 0 ? fade : 0.45 * fade
      );
    }
  }
}

/** Draws the bursts that `launch` adds on every hit. */
const startShow = (trail: number, launch: (music: MusicPulse) => Burst[]) => {
  let bursts: Burst[] = [];
  return (music: MusicPulse, field: Field) => {
    if (music.hit || music.frame === 0) bursts.push(...launch(music));
    bursts = bursts
      .map((burst) => ({ ...burst, age: burst.age + 1 }))
      .filter(({ age, lifetime }) => age < lifetime);
    for (const burst of bursts) if (burst.age >= 0) drawBurst(field, burst, trail, music.treble);
  };
};

export const bigBurst = defineEffect({
  id: 'fireworks-2',
  name: 'Fireworks 2',
  description:
    'One big burst on every beat, as wide as the matrix, with long tails and a second burst inside',
  shared,
  params: {
    rays: count('Rays', 12, 24, 16),
    trail: percent('Trail', 0.6),
    inner: toggle('Second burst', true)
  },
  start: (p) =>
    startShow(p.trail, ({ beats, energy }) => {
      const outer: Burst = {
        x: CENTER + (hash01(beats, 5) - 0.5) * 5,
        y: CENTER + (hash01(beats, 6) - 0.7) * 4,
        reach: CENTER * (0.75 + 0.25 * energy),
        rays: p.rays,
        angle: 0,
        seed: beats,
        age: 0,
        lifetime: 34
      };
      const inner = {
        ...outer,
        reach: outer.reach * 0.55,
        rays: Math.floor(p.rays / 2),
        angle: TAU / p.rays / 2,
        seed: beats + 50
      };
      return p.inner ? [outer, inner] : [outer];
    })
});

/** Never lands twice in the same direction. */
const GOLDEN_ANGLE = 2.4;

export const finale = defineEffect({
  id: 'fireworks-3',
  name: 'Fireworks 3',
  description: 'The finale: small bursts all over the sky, a few after every beat',
  shared,
  params: { bursts: count('Bursts a beat', 1, 4, 3), trail: percent('Trail', 0.4) },
  start: (p) =>
    startShow(p.trail, ({ beats }) =>
      Array.from({ length: p.bursts }, (_, i): Burst => {
        const seed = beats * 5 + i;
        const distance = CENTER * (0.35 + 0.35 * hash01(seed, 8));
        return {
          x: CENTER + Math.cos(seed * GOLDEN_ANGLE) * distance,
          y: CENTER + Math.sin(seed * GOLDEN_ANGLE) * distance,
          reach: 4.5 + 2.5 * hash01(seed, 9),
          rays: 8,
          angle: (TAU / 16) * (seed % 2),
          seed,
          age: -2 * i,
          lifetime: 26
        };
      })
    )
});
