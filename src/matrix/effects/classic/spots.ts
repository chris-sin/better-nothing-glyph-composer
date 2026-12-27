import { clamp, hash01, soft, TAU } from '../../draw/math';
import { CENTER, MATRIX_SIZE, PIXEL_COUNT } from '../../lib/matrix';
import { BASS, BEAT, TREBLE } from '@/lib/audio_detection/hit_detector';
import { defineEffect } from '../effect';
import { count, percent, range } from '../params';

export const bassBlobs = defineEffect({
  id: 'bassblobs',
  name: 'Bass blobs',
  description: 'Blobs circling the centre that swell with the bass',
  shared: { follow: BASS, fade: 260 },
  params: {
    blobCount: count('Blobs', 2, 5, 3),
    blobSize: range('Blob size', 0, 2, 1),
    blobSpeed: range('Blob speed', 0, 2, 1),
    mergeIntensity: percent('Merge', 0.5)
  },
  start: (p) => {
    let time = 0;
    return ({ drive, pulse }, field) => {
      time += 0.012 * p.blobSpeed * (0.5 + drive);
      const size = (2 + p.blobSize * 2.5) * (0.5 + 0.8 * drive + 0.25 * pulse);
      const blobs = Array.from({ length: p.blobCount }, (_, blob) => {
        const angle = time + (blob * TAU) / p.blobCount;
        const orbit = 5.5 + 1.5 * Math.sin(time * 1.7 + blob);
        return { x: CENTER + Math.cos(angle) * orbit, y: CENTER + Math.sin(angle) * orbit };
      });
      field.paint(({ col, row }) => {
        const levels = blobs.map(({ x, y }) => {
          const nearness = Math.max(0, 1 - Math.hypot(col - x, row - y) / size);
          return nearness ** 0.8 * (0.2 + 0.8 * drive);
        });
        const added = Math.min(
          1,
          levels.reduce((sum, level) => sum + level)
        );
        return Math.max(...levels) * (1 - p.mergeIntensity) + added * p.mergeIntensity;
      });
    };
  }
});

const MAX_SPARKLES = 96;

export const trebleSparkles = defineEffect({
  id: 'treblesparkles',
  name: 'Treble sparkles',
  description: 'Sparkles burst on hi-hats and cymbals',
  shared: { follow: TREBLE, fade: 150 },
  params: {
    sparkleCount: percent('Count', 0.6),
    sparkleDuration: percent('Duration', 0.4),
    sparkleSize: percent('Size', 0.5)
  },
  start: (p) => {
    const size = 0.6 + p.sparkleSize * 1.6;
    const reach = Math.ceil(size);
    let sparkles: { x: number; y: number; age: number; lifetime: number; level: number }[] = [];
    let added = 0;
    let due = 0;
    const add = (strength: number) => {
      const angle = hash01(added, 11) * TAU;
      const radius = Math.sqrt(hash01(added, 23)) * (CENTER - 0.5);
      sparkles.push({
        x: CENTER + Math.cos(angle) * radius,
        y: CENTER + Math.sin(angle) * radius,
        age: 0,
        lifetime: Math.trunc(6 + p.sparkleDuration * 34 * (0.6 + 0.8 * hash01(added, 5))),
        level: strength * (0.7 + 0.3 * hash01(added, 7))
      });
      added++;
    };
    return ({ hit, drive }, field) => {
      if (hit) for (let i = 0; i < Math.trunc(4 + p.sparkleCount * 12); i++) add(1);
      for (due += drive * p.sparkleCount * 1.5; due >= 1; due--) add(0.5 + 0.5 * drive);
      sparkles = sparkles.slice(-MAX_SPARKLES).filter(({ age, lifetime }) => age < lifetime);
      for (const sparkle of sparkles) {
        const { x, y, lifetime, level } = sparkle;
        const fade = (1 - sparkle.age++ / lifetime) ** 1.5 * level;
        field.area(
          Math.round(x),
          Math.round(y),
          reach,
          (col, row) => soft(size * 0.5, Math.hypot(col - x, row - y), 0.9) * fade
        );
      }
    };
  }
});

export const peakDetectors = defineEffect({
  id: 'peakdetectors',
  name: 'Peak detectors',
  description: 'Blooms around the ring where a band peaks, bass at the top',
  shared: { follow: BEAT, fade: 220 },
  params: {
    threshold: percent('Threshold', 0.4),
    bloomSize: range('Bloom size', 0, 2, 1),
    peakHold: percent('Peak hold', 0.3)
  },
  start: (p) => {
    const threshold = 0.1 + p.threshold * 0.6;
    const bloom = 1.8 + p.bloomSize * 2.2;
    const orbit = CENTER - bloom * 0.6 - 0.5;
    const held: number[] = [];
    return ({ bands, pulse }, field) =>
      bands.forEach((level, band) => {
        const over = clamp((level - threshold) / (1 - threshold));
        const peak = Math.max(over, (held[band] ?? 0) * (0.8 + 0.18 * p.peakHold));
        held[band] = peak;
        if (peak < 0.02) return;
        const angle = (TAU * band) / bands.length - Math.PI / 2;
        const radius = bloom * (0.6 + 0.4 * peak + 0.25 * pulse);
        const [x, y] = [Math.cos(angle), Math.sin(angle)].map((d) => CENTER + d * orbit);
        field.dot(x, y, radius * 0.55, 0.35 + 0.65 * peak, radius * 0.9);
      });
  }
});

export const pingPong = defineEffect({
  id: 'stereopingpong',
  name: 'Ping-pong',
  description: 'A ball batted left and right on beats; with stereo sound it follows the balance',
  shared: { follow: BEAT, fade: 220 },
  params: {
    dotSize: range('Ball size', 0, 1, 0.65),
    movementSpeed: range('Swing', 0, 1.5, 1),
    smoothing: range('Smoothing', 0, 0.95, 0.75),
    trail: percent('Trail', 0.5)
  },
  start: (p) => {
    const trail = new Float32Array(PIXEL_COUNT);
    const kept = p.smoothing * 0.9;
    let position = 0;
    return ({ pan, beats, energy, pulse }, field) => {
      const isStereo = Math.abs(pan) > 0.04;
      const target = isStereo ? clamp(pan * 3, -1, 1) : beats % 2 === 0 ? -0.7 : 0.7;
      position = position * kept + target * (1 - kept);
      const strength = Math.max(energy, pulse);
      const x = CENTER + position * CENTER * 0.75 * p.movementSpeed;
      const size = (1.5 + p.dotSize * 3) * (0.75 + 0.35 * strength);
      field.paint(({ col, row }) => {
        const distance = Math.hypot(col - x, row - CENTER);
        const level = soft(size * 0.6, distance, size * 0.8) * (0.45 + 0.55 * strength);
        const pixel = row * MATRIX_SIZE + col;
        trail[pixel] = Math.max(trail[pixel] * (0.55 + 0.4 * p.trail), level);
        return Math.max(level, trail[pixel] * p.trail);
      });
    };
  }
});

export const energyNebula = defineEffect({
  id: 'nebula',
  name: 'Energy nebula',
  description: 'Soft glowing clouds drifting around, swelling with the bass',
  shared: { follow: BASS, fade: 350, curve: 1.3 },
  params: {
    blobCount: count('Clouds', 3, 8, 5),
    flowIntensity: range('Flow', 0, 2, 1),
    softness: range('Softness', 0, 1, 0.6),
    colorShift: percent('Variation', 0.5)
  },
  start: (p) => {
    let time = 0;
    return ({ drive, pulse }, field) => {
      time += 0.012 * p.flowIntensity * (0.5 + drive);
      const size = (3.5 + p.softness * 5) * (0.8 + 0.3 * drive + 0.2 * pulse);
      for (let cloud = 0; cloud < p.blobCount; cloud++) {
        const x = CENTER + Math.sin(time + cloud * 2.1) * 7 * Math.cos(time * 0.31 + cloud);
        const y = CENTER + Math.cos(time * 0.9 + cloud * 2.1) * 7;
        const shade = 1 - (cloud * p.colorShift * 0.6) / p.blobCount;
        field.area(x, y, size * 2, (col, row) => {
          const distance = Math.hypot(col - x, row - y) / size;
          return distance < 2 ? Math.exp(-(distance ** 2)) * shade * (0.2 + 0.8 * drive) : 0;
        });
      }
    };
  }
});
