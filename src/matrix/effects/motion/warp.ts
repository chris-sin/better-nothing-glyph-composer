import { hash01, TAU, wrap } from '../../draw/math';
import { Particles } from '../../draw/particles';
import { CENTER } from '../../lib/matrix';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import { defineEffect } from '../effect';
import { count, percent, range } from '../params';

const shared = { follow: BEAT, fade: 260, curve: 1.1 };
const jump = percent('Jump on hits', 0.6, 'music');

export const warpStars = defineEffect({
  id: 'warp',
  name: 'Warp speed 1',
  description:
    'Stars stream out from the middle, faster with the music; every hit jumps to full speed with long streaks',
  shared,
  params: {
    stars: count('Stars', 10, 40, 24),
    streak: range('Streak length', 0.5, 3, 1.5),
    jump
  },
  start: (p) => {
    const stars = new Particles(p.stars);
    let boost = 0;
    let added = 0;
    return ({ hit, energy, pulse }, field) => {
      boost = boost * 0.92 + (hit ? 0.25 * p.jump : 0);
      for (let missing = p.stars - stars.alive.length; missing > 0; missing--) {
        const angle = hash01(added, 41) * TAU;
        const radius = 0.5 + hash01(added++, 42) * 3;
        const [vx, vy] = [Math.cos(angle), Math.sin(angle)];
        stars.add({ x: CENTER + vx * radius, y: CENTER + vy * radius, vx, vy });
      }
      for (const star of stars.alive) {
        const { x, y, vx, vy } = star;
        const distance = Math.hypot(x - CENTER, y - CENTER);
        const step = (0.03 + 0.05 * energy + boost) * (0.3 + distance * 0.15);
        const length = Math.max(step * 4, 0.6) * p.streak;
        const level = (0.2 + (distance / CENTER) * 0.6) * (0.2 + 0.8 * pulse);
        field.line(x - vx * length, y - vy * length, x, y, level, 0.9);
        star.x += vx * step;
        star.y += vy * step;
        if (distance > CENTER + 2) star.life = 0;
      }
    };
  }
});

const streakParams = {
  rays: count('Streaks', 20, 48, 32),
  streak: percent('Streak length', 0.5),
  jump
};

/** Streaks on evenly spread rays. `turn` winds them round towards the rim, in radians. */
const startStreaks = (
  p: Record<keyof typeof streakParams, number>,
  turn: number
): ReturnType<typeof warpStars.start> => {
  let travelled = 0;
  let boost = 0;
  return ({ hit, energy, pulse }, field) => {
    boost = boost * 0.92 + (hit ? 0.035 * p.jump : 0);
    travelled += 0.006 + 0.012 * energy + boost;
    const length = Math.min(0.2 + 0.5 * p.streak + 3 * boost, 0.85);
    for (let ray = 0; ray < p.rays; ray++) {
      const offset = travelled * (0.8 + 0.4 * hash01(ray, 3)) - hash01(ray, 4);
      // Every other ray starts further out, where there is room for it.
      const start = Math.max(1.5, (p.rays / TAU) * (ray % 2 === 0 ? 0.75 : 1.5));
      for (let radius = start; radius <= CENTER + 0.5; radius += 0.5) {
        const behind = wrap(offset - Math.log(radius) * 0.8, 1);
        if (behind >= length) continue;
        const angle = (TAU * ray) / p.rays + (turn * radius) / CENTER;
        field.put(
          Math.round(CENTER + Math.cos(angle) * radius),
          Math.round(CENTER + Math.sin(angle) * radius),
          (1 - (0.75 * behind) / length) * (0.45 + (0.55 * radius) / CENTER) * (0.75 + 0.25 * pulse)
        );
      }
    }
  };
};

export const warpStreaks = defineEffect({
  id: 'warp-2',
  name: 'Warp speed 2',
  description: 'The whole sky streams past in long streaks, denser and faster with every hit',
  shared,
  params: streakParams,
  start: (p) => startStreaks(p, 0)
});

export const wormhole = defineEffect({
  id: 'warp-3',
  name: 'Warp speed 3',
  description: 'The streaks wind round into a wormhole',
  shared,
  params: { ...streakParams, swirl: percent('Swirl', 0.5) },
  start: (p) => startStreaks(p, 0.4 + 1.6 * p.swirl)
});
