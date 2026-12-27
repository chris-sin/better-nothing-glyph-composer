import { hasLed } from '../../draw/field';
import { angleBetween, hash01, sampleAt, soft, TAU, wrap } from '../../draw/math';
import { CENTER, FPS, MATRIX_SIZE, PIXELS } from '../../lib/matrix';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import { defineEffect } from '../effect';
import { choice, count, percent, range, toggle } from '../params';

const BLIP_KEPT = Math.exp(-1 / (0.9 * FPS));

export const radar = defineEffect({
  id: 'radar',
  name: 'Radar',
  description:
    'A spoke sweeps round with a fading trail; it speeds up with the music, kicks on beats and leaves blips',
  shared: { follow: BEAT, fade: 220, curve: 1.3 },
  params: {
    arms: count('Spokes', 1, 4, 1),
    trail: percent('Trail', 0.5, 'shape', [0.1, 1]),
    speed: range('Speed', 0, 2, 1),
    hub: percent('Centre', 0.3),
    kick: percent('Beat kick', 0.5, 'music'),
    blips: percent('Blips on hits', 0.6, 'music')
  },
  start: (p) => {
    const sector = TAU / p.arms;
    let blips: { x: number; y: number; level: number }[] = [];
    let angle = -Math.PI / 2;
    let push = 0;
    return ({ hit, beats, energy, drive, pulse }, field) => {
      if (hit) {
        push += 0.18 * p.kick;
        for (let i = 0; i < Math.round(p.blips * 3); i++) {
          const radius = 3 + hash01(beats, i) * (CENTER - 4);
          const behind = angle - 0.15 - hash01(i, beats) * 0.3;
          const [x, y] = [Math.cos(behind), Math.sin(behind)].map((d) => CENTER + d * radius);
          blips.push({ x, y, level: 1 });
        }
        blips = blips.slice(-12);
      }
      push *= 0.88;
      angle += (0.012 + 0.05 * energy) * p.speed * 2 + push;
      for (const blip of blips) blip.level *= BLIP_KEPT;
      blips = blips.filter(({ level }) => level >= 0.03);

      const strength = 0.3 + 0.7 * Math.max(drive, energy);
      field.paint((pixel) => {
        const behind = wrap(angle - pixel.angle, sector) / sector;
        let level = behind < p.trail ? (1 - behind / p.trail) ** 1.6 * strength : 0;
        if (behind < 0.05 || behind > 0.985) level = Math.max(level, 0.5 + 0.5 * pulse);
        level *= 0.55 + 0.45 * Math.min(pixel.distance / CENTER, 1);
        return Math.max(level, p.hub * soft(1.2 + 1.5 * pulse, pixel.distance, 1.2));
      });
      for (const { x, y, level } of blips) field.dot(x, y, 0.6, level, 0.9);
    };
  }
});

export const scanner = defineEffect({
  id: 'scanner',
  name: 'Scanner',
  description:
    'A sweeping bar shaped by the spectrum along its length; it flares and leaps forward on every beat',
  shared: { follow: BEAT, fade: 200, curve: 1.4 },
  params: {
    tilt: range('Angle', 0, 165, 0, { step: 15, format: (value) => `${value}°` }),
    thickness: count('Thickness', 1, 5, 2),
    trail: percent('Trail', 0.45),
    speed: range('Speed', 0, 2, 1),
    motion: choice('Motion', ['Sweep', 'Bounce'], 1),
    eq: percent('Spectrum along the bar', 0.7, 'music'),
    push: percent('Beat push', 0.6, 'music'),
    turn: toggle('Turn on beats', false, 'music')
  },
  start: (p) => {
    const reach = CENTER + 1.5;
    const trail = p.trail * reach;
    let phase = 0;
    let surge = 0;
    let targetTilt = (p.tilt * Math.PI) / 180;
    let tilt = targetTilt;
    return ({ hit, pulse, energy, drive, bands }, field) => {
      if (hit) {
        surge += 0.012 * p.push;
        if (p.turn) targetTilt += Math.PI / 4;
      }
      surge *= 0.9;
      tilt += (targetTilt - tilt) * 0.12;
      phase += (0.002 + 0.016 * energy) * p.speed + surge;

      const lap = phase % 1;
      const isReturning = p.motion === 1 && lap >= 0.5;
      const travelled = p.motion === 0 ? lap : isReturning ? 2 - lap * 2 : lap * 2;
      const position = (travelled * 2 - 1) * reach;
      const [forwardX, forwardY] = [-Math.sin(tilt), Math.cos(tilt)];
      const strength = 0.35 + 0.65 * Math.max(drive, energy);

      field.paint(({ col, row }) => {
        const [x, y] = [col - CENTER, row - CENTER];
        const along = x * forwardX + y * forwardY;
        const band = sampleAt(bands, (x * forwardY - y * forwardX) / (2 * CENTER) + 0.5);
        const halfWidth = p.thickness / 2 + 1.5 * p.push * pulse + 3 * p.eq * band;
        let level = soft(halfWidth, Math.abs(along - position), 0.8) * (0.3 + 0.7 * pulse);
        const behind = (position - along) * (isReturning ? -1 : 1);
        if (behind > halfWidth && behind < trail) {
          level = Math.max(level, (1 - behind / trail) ** 1.5 * 0.8 * strength);
        }
        return level * (1 - p.eq + p.eq * (0.25 + 0.75 * band));
      });
    };
  }
});

/** Pixels between each LED and the nearest gap, counted from 1 at the edge. */
const DEPTHS = PIXELS.map(({ col, row, visible }) => {
  if (!visible) return Infinity;
  let depth = 1;
  while (
    depth < 4 &&
    [-depth, depth].every((offset) => hasLed(col + offset, row) && hasLed(col, row + offset))
  ) {
    depth++;
  }
  return depth;
});

const RIPPLE_SECONDS = 1.4;
const [SPECTRUM, COMETS] = [0, 1];

export const halo = defineEffect({
  id: 'halo',
  name: 'Halo',
  description:
    'Only the outer ring lights: a spectrum around the edge, chasing comets, or ripples running round from each beat',
  shared: { follow: BEAT, fade: 240, curve: 1.2 },
  params: {
    style: choice('Style', ['Spectrum', 'Comets', 'Ripples'], COMETS),
    width: count('Ring width', 1, 3, 2),
    comets: count('Comets', 1, 4, 2),
    spin: range('Spin', -1, 1, 0.4),
    inner: percent('Inner rings', 0.6),
    flash: percent('Beat flash', 0.4, 'music')
  },
  start: (p) => {
    let ripples: { angle: number; age: number }[] = [];
    let turned = 0;
    return ({ hit, beats, energy, drive, pulse, bands }, field) => {
      turned += p.spin * (0.01 + 0.04 * energy + (hit ? 0.12 : 0));
      if (hit) ripples = [...ripples.slice(-5), { angle: turned + hash01(beats, 7) * TAU, age: 0 }];
      for (const ripple of ripples) ripple.age += 1 / FPS;
      ripples = ripples.filter(({ age }) => age <= RIPPLE_SECONDS);

      const levelAt = (angle: number) => {
        if (p.style === SPECTRUM) {
          const fromBottom = angleBetween(angle, Math.PI / 2 + turned) / Math.PI;
          return (0.15 + 0.85 * sampleAt(bands, fromBottom)) * (0.8 + 0.2 * pulse);
        }
        if (p.style === COMETS) {
          const sector = TAU / p.comets;
          const behind = wrap(turned * 3 - angle, sector) / sector;
          const tail = 0.5 + 0.35 * energy;
          return Math.max(0, 1 - behind / tail) ** 2 * (0.7 + 0.3 * Math.max(drive, energy));
        }
        const fronts = ripples.map(({ angle: origin, age }) => {
          const fromFront = angleBetween(angle, origin) - age * 4.5;
          return Math.exp(-(fromFront ** 2) / 0.08) * (1 - age / RIPPLE_SECONDS);
        });
        return Math.max(0.2 + 0.3 * energy, ...fronts);
      };

      field.paint(({ col, row, angle }) => {
        const depth = DEPTHS[row * MATRIX_SIZE + col];
        if (depth > p.width) return 0;
        const level = Math.max(levelAt(angle), p.flash * pulse * 0.6);
        return depth > 1 ? level * p.inner * (1 - 0.3 * (depth - 2)) : level;
      });
    };
  }
});
