import { clamp, hash01, Spring } from '../../draw/math';
import { Particles } from '../../draw/particles';
import { insideHeart } from '../../draw/paths';
import { CENTER, MATRIX_SIZE } from '../../lib/matrix';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import { defineEffect } from '../effect';
import { choice, count, percent, range } from '../params';

const LAST = MATRIX_SIZE - 1;

export const bubbles = defineEffect({
  id: 'bubbles',
  name: 'Bubbles',
  description:
    'Bubbles float up, bigger on the bass; every hit pops a few into rings and the treble fizzes',
  shared: { follow: BEAT, fade: 240, curve: 1.1 },
  params: {
    amount: percent('Amount', 0.6, 'shape', [0.2, 1]),
    size: range('Size', 0.5, 1.5, 1),
    pop: percent('Pop on hits', 0.7, 'music')
  },
  start: (p) => {
    const floating = new Particles(18);
    const popped = new Particles(10);
    const fizz = new Particles(20);
    let added = 0;
    return ({ hit, frame, energy, bass, treble, pulse }, field) => {
      if (frame === 0 || hash01(frame, 21) < p.amount * (0.08 + 0.16 * energy)) {
        const size = (1.6 + 2 * bass) * p.size;
        floating.add({
          x: CENTER + (hash01(added, 2) - 0.5) * 16,
          y: LAST + size - (frame === 0 ? 8 : 0),
          vy: -(0.08 + 0.05 * hash01(added, 4)),
          size
        });
        added++;
      }
      if (hash01(frame, 23) < 0.15 * treble) {
        fizz.add({ x: CENTER + (hash01(frame, 24) - 0.5) * 18, y: LAST, vy: -0.3 });
      }
      if (hit && p.pop > 0) {
        const highestFirst = floating.alive.sort((a, b) => a.y - b.y || a.slot - b.slot);
        const popCount = Math.max(1, Math.round(highestFirst.length * p.pop));
        for (const bubble of highestFirst.slice(0, popCount)) {
          popped.add({ x: bubble.x, y: bubble.y, size: bubble.size });
          bubble.life = 0;
        }
      }

      // They rise in surges with the beat.
      for (const bubble of floating.alive) bubble.y += bubble.vy * (1.4 * pulse - 0.7);
      floating.step({ ageing: 0.002 });
      popped.step({ ageing: 0.06 });
      fizz.step({ ageing: 0.03 });

      for (const bubble of floating.alive) {
        bubble.x += Math.sin(frame * 0.05 + bubble.slot) * 0.04;
        const { x, y, size } = bubble;
        if (y < -size - 1) bubble.life = 0;
        field.dot(x, y, size, 0.06);
        field.ring(x, y, size, 0.3 + 0.7 * pulse);
        field.put(Math.trunc(x - size * 0.4), Math.trunc(y - size * 0.4), 0.9);
      }
      for (const { x, y, size, life } of popped.alive) {
        field.ring(x, y, size + (1 - life) * 3, life, 0.8);
      }
      for (const { x, y, life } of fizz.alive) field.put(Math.trunc(x), Math.trunc(y), 0.6 * life);
    };
  }
});

export const heartbreak = defineEffect({
  id: 'heartbreak',
  name: 'Heartbreak',
  description:
    'A heart that beats with the kick, cracks a little on each hit, breaks apart on the drop and mends again',
  shared: { follow: BEAT, fade: 220, curve: 1.2 },
  params: {
    style: choice('Style', ['Filled', 'Outline']),
    beat: percent('Beat', 0.6, 'music'),
    breakEvery: count('Breaks every', 8, 32, 16)
  },
  start: (p) => {
    const gap = new Spring(0, 0.05, 0.85);
    let cracks = 0;
    return ({ hit, pulse, energy }, field) => {
      if (hit) {
        cracks = (cracks + 1) % p.breakEvery;
        if (cracks === 0) gap.kick(1.2);
      }
      const apart = Math.max(0, gap.step());
      const size = 8.5 * (1 + 0.14 * p.beat * pulse);
      field.paint(({ col, row }) => {
        const half = col < CENTER ? -1 : 1;
        const inside = insideHeart((col - CENTER - half * apart) / size, (row - CENTER) / size);
        const level = clamp(p.style ? 1 - Math.abs(inside) * 6 : inside * 5);
        // A zigzag down the middle that gets longer with each hit.
        const crackX = CENTER + Math.sin(row * 1.7) * 0.9;
        const depth = (row - CENTER + size * 0.9) / (size * 1.9);
        const isCrack = Math.abs(col - crackX) < 0.7 && depth < cracks / p.breakEvery;
        return level * (isCrack ? 0.1 : 1) * (0.45 + 0.55 * Math.max(pulse, energy * 0.5));
      });
    };
  }
});
