import { fadePerFrame, hash01, wrap } from '../../draw/math';
import { BEAT, ENERGY } from '@/lib/audio_detection/hit_detector';
import { MIN_FLASH_GAP } from '../../sync/flash_limit';
import { defineEffect } from '../effect';
import { choice, percent, range } from '../params';

export const aliveThing = defineEffect({
  id: 'alivething',
  name: 'Alive thing',
  description: 'Interfering waves that breathe and quicken with the music',
  shared: { follow: ENERGY, fade: 260, curve: 1.6 },
  params: {
    waveComplexity: range('Complexity', 0, 2, 1),
    movementSpeed: range('Speed', 0, 2, 1),
    patternDensity: range('Density', 0, 1, 0.8),
    variation: percent('Beat wobble', 0.5, 'music')
  },
  start: (p) => {
    const scale = 0.1 + p.waveComplexity * 0.4;
    let time = 0;
    return ({ drive, pulse }, field) => {
      time += 0.05 * p.movementSpeed * (0.4 + 1.6 * drive);
      const wobble = pulse * p.variation * 0.9;
      const level = (0.15 + 0.85 * drive) * (0.5 + p.patternDensity * 0.5);
      field.paint(({ col, row, distance }) => {
        const waves =
          Math.sin((row + col) * scale + time + wobble) +
          Math.sin((row - col) * scale * 1.3 + time * 0.7 - wobble) +
          Math.sin(distance * scale * 1.6 - time * 1.2 + wobble * 2);
        return (waves / 6 + 0.5) * level;
      });
    };
  }
});

export const checkerboard = defineEffect({
  id: 'checkerboard',
  name: 'Checkerboard',
  description: 'A turning checkerboard that swaps its squares on beats',
  shared: { follow: BEAT, fade: 200 },
  params: {
    squareSize: range('Square size', 0, 1, 0.5),
    rotationSpeed: range('Rotation speed', 0, 2, 0.6),
    colorShift: percent('Swap on beats', 0.7, 'music')
  },
  start: (p) => {
    const size = 2 + p.squareSize * 4;
    let turned = 0;
    let swaps = 0;
    let sinceSwap = Infinity;
    return ({ hit, beats, energy, pulse }, field) => {
      sinceSwap++;
      if (hit && sinceSwap >= MIN_FLASH_GAP && hash01(beats, 41) < p.colorShift) {
        swaps++;
        sinceSwap = 0;
      }
      turned += 0.006 * p.rotationSpeed * (0.5 + energy);
      const lit = 0.3 + 0.7 * Math.max(energy * 0.8, pulse);
      field.paint(({ angle, distance }) => {
        const [x, y] = [Math.cos(angle + turned), Math.sin(angle + turned)].map((direction) =>
          Math.floor((direction * distance) / size)
        );
        return wrap(x + y + swaps, 2) === 0 ? lit : 0.06;
      });
    };
  }
});

const FLASH_EVERY = [1, 2, 4];

export const strobe = defineEffect({
  id: 'strobe',
  name: 'Strobe',
  description: 'The whole circle flashes on the beat (at most 3 flashes a second)',
  shared: { follow: BEAT, fade: 110 },
  params: {
    every: choice('Flash on', ['Every beat', 'Every 2nd', 'Every 4th'], 0, 'music')
  },
  start: (p) => {
    const kept = fadePerFrame(p.fade);
    let flash = 0;
    let hits = 0;
    let sinceFlash = Infinity;
    return ({ hit }, field) => {
      sinceFlash++;
      flash *= kept;
      if (hit && hits++ % FLASH_EVERY[p.every] === 0 && sinceFlash >= MIN_FLASH_GAP) {
        flash = 1;
        sinceFlash = 0;
      }
      field.levels.fill(0.85 * flash);
    };
  }
});

export const noiseField = defineEffect({
  id: 'noisefield',
  name: 'Noise field',
  description: 'A flowing field that breathes with loudness',
  shared: { follow: ENERGY, fade: 260, curve: 1.5 },
  params: {
    noiseScale: range('Detail', 0, 2, 1),
    flowSpeed: range('Flow speed', 0, 2, 1)
  },
  start: (p) => {
    const scale = 0.1 + p.noiseScale * 0.3;
    let time = 0;
    return ({ drive }, field) => {
      time += 0.03 * p.flowSpeed * (0.3 + 1.5 * drive);
      field.paint(({ col, row }) => {
        const noise =
          Math.sin(col * scale + time) * Math.cos(row * scale * 1.1 - time * 0.7) +
          Math.sin((col - row) * scale * 0.6 + time * 0.5) * 0.5;
        return ((noise + 1.5) / 3) * (0.15 + 0.85 * drive);
      });
    };
  }
});
