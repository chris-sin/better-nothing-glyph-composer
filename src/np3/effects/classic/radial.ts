import { ringAt, soft, TAU, wrap } from '../../draw/math';
import { CENTER } from '../../lib/matrix';
import { BEAT, ENERGY } from '@/lib/audio_detection/hit_detector';
import { defineEffect } from '../effect';
import { count, percent, range } from '../params';

export const pulseRings = defineEffect({
  id: 'pulse',
  name: 'Pulse',
  description: 'A ring bursts from the centre on every beat',
  shared: { follow: BEAT, fade: 260 },
  params: {
    pulseSpeed: range('Ring speed', 0.3, 2, 1),
    ringThickness: range('Ring width', 0.2, 1, 0.5),
    fadeIntensity: percent('Fade towards the rim', 0.5),
    core: percent('Centre glow', 0.6)
  },
  start: (p) => {
    // At normal speed a ring reaches the edge in about 0.6 s.
    const speed = (CENTER / 34) * p.pulseSpeed;
    const width = 0.8 + p.ringThickness * 2.4;
    let rings: { radius: number; strength: number }[] = [];
    return ({ hit, energy, bass, pulse }, field) => {
      if (hit) rings.push({ radius: 0, strength: 0.65 + 0.35 * Math.max(energy, bass) });
      for (const ring of rings) ring.radius += speed;
      rings = rings.filter(({ radius }) => radius <= CENTER + 2).slice(-8);
      field.paint(({ distance }) =>
        rings.reduce(
          (level, { radius, strength }) => {
            const fade = 1 - (p.fadeIntensity * radius * 0.8) / CENTER;
            return Math.max(level, ringAt(distance, radius, width) * strength * fade);
          },
          p.core * (0.25 + 0.75 * pulse) * soft(1.2 + 2 * pulse, distance, 1.6)
        )
      );
    };
  }
});

export const spinny = defineEffect({
  id: 'spinny',
  name: 'Spinny',
  description: 'A spinning star that speeds up with the music and kicks on beats',
  shared: { follow: ENERGY, fade: 200, curve: 1.4 },
  params: {
    rotationSpeed: range('Rotation speed', 0, 2, 1),
    bladeCount: count('Blades', 3, 8, 4),
    bladeLength: range('Blade length', 0.3, 1, 1),
    centerBrightness: percent('Centre glow', 0.3),
    kick: percent('Beat kick', 0.6, 'music')
  },
  start: (p) => {
    const reach = CENTER * p.bladeLength + 0.5;
    let turned = 0;
    let push = 0;
    return ({ hit, drive, pulse }, field) => {
      push = (push + (hit ? 0.25 * p.kick : 0)) * 0.9;
      turned += (0.02 + 0.08 * drive) * p.rotationSpeed + push;
      field.paint(({ distance, angle }) => {
        const blade = Math.sin(angle * p.bladeCount + turned - distance * 0.12) * 0.5 + 0.5;
        const falloff = Math.max(0, 1 - distance / reach) ** 0.6;
        return (
          blade ** 1.5 * falloff * (0.35 + 0.65 * drive) +
          p.centerBrightness * soft(1.5 + 1.5 * pulse, distance, 1.5)
        );
      });
    };
  }
});

export const radialSpokes = defineEffect({
  id: 'radialspokes',
  name: 'Radial spokes',
  description: 'Spokes from the centre, one per frequency band, as long as the band is loud',
  shared: { follow: BEAT, fade: 160 },
  params: {
    spokeCount: count('Spokes', 8, 32, 16),
    spokeLength: range('Spoke length', 0.3, 1, 0.95),
    rotationSpeed: range('Rotation speed', 0, 2, 0.6),
    kick: percent('Beat kick', 0.5, 'music')
  },
  start: (p) => {
    const longest = CENTER * p.spokeLength;
    let turned = 0;
    let push = 0;
    return ({ hit, bands }, field) => {
      push = (push + (hit ? 0.12 * p.kick : 0)) * 0.88;
      turned += 0.01 * p.rotationSpeed + push;
      field.paint(({ distance, angle }) => {
        if (distance > longest + 1) return 0;
        const position = wrap((angle + turned) / TAU, 1) * p.spokeCount;
        const spoke = Math.floor(position) % p.spokeCount;
        const fromMiddle = Math.abs(position - spoke - 0.5) * 2;
        const band = bands[Math.floor((spoke * bands.length) / p.spokeCount)];
        return (
          soft(1.5 + band * (longest - 1.5), distance, 1.2) *
          soft(0.55, fromMiddle, 0.5) *
          (1 - (0.5 * distance) / (longest + 1))
        );
      });
    };
  }
});

export const shadeCycle = defineEffect({
  id: 'huecycle',
  name: 'Shade cycle',
  description: 'A brightness sweep around the circle that turns faster with the music',
  shared: { follow: ENERGY, fade: 300 },
  params: {
    cycleSpeed: range('Cycle speed', 0, 2, 1),
    saturation: percent('Depth', 0.8)
  },
  start: (p) => {
    let turned = 0;
    return ({ drive, pulse }, field) => {
      turned += p.cycleSpeed * (0.015 * (0.3 + 2 * drive) + 0.05 * pulse);
      field.paint(({ angle }) => {
        const shade = wrap((angle + turned) / TAU, 1);
        return (1 - p.saturation + p.saturation * shade) * (0.2 + 0.8 * drive);
      });
    };
  }
});

export const bandRing = defineEffect({
  id: 'ambisonicradial',
  name: 'Band ring',
  description: 'A ring whose radius in each sector follows a band',
  shared: { follow: BEAT, fade: 180 },
  params: {
    octantCount: count('Sectors', 4, 16, 8),
    radiusMultiplier: range('Radius', 0.4, 1.2, 0.95),
    smoothing: range('Softness', 0.05, 1, 0.45)
  },
  start: (p) => {
    const largest = CENTER * p.radiusMultiplier;
    const width = 0.8 + largest * p.smoothing * 0.5;
    return ({ bands, pulse }, field) => {
      const radiusOf = (sector: number) =>
        2 +
        bands[Math.floor(((sector % p.octantCount) * bands.length) / p.octantCount)] *
          (largest - 2);
      field.paint(({ distance, angle }) => {
        const position = (wrap(angle) / TAU) * p.octantCount;
        const sector = Math.floor(position);
        const mix = position - sector;
        // Blends neighbours, so that the outline is a smooth closed shape.
        const radius = radiusOf(sector) * (1 - mix) + radiusOf(sector + 1) * mix;
        return ringAt(distance, radius, width) * (0.55 + 0.45 * pulse);
      });
    };
  }
});
