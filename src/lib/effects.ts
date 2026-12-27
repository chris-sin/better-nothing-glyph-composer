import { kMaxBrightness, kTimeStepMilis } from './consts';
import { msToFrame } from './time';

export const kImportedEffectId = 101;

export const kEffectNames: Record<number, string> = {
  0: 'Constant Brightness',
  1: 'Smooth Fade',
  2: 'Fade In',
  3: 'Fade Out',
  4: 'Fade In & Out',
  5: 'Strobe',
  6: 'Chaos',
  7: 'Single Heartbeat',
  8: 'Chaos v2',
  9: 'Max Strobe!',
  10: 'Pulse End',
  11: 'Metronome - 1s'
};

/** Rounds, but never turns a dim light fully off. */
const round = (value: number) => (value < 1 ? Math.ceil(value) : Math.round(value));

/** Brightness factor of one heartbeat: a full pulse, a half pulse, then a rest. */
function heartbeat(frame: number, length: number): number {
  const pulse = Math.floor(length / 5);
  const phase = Math.floor(frame / pulse);
  const progress = (frame % pulse) / pulse;
  return [progress, 1 - progress, progress / 2, (1 - progress) / 2][phase] ?? 0;
}

function pulseEnd(frame: number, length: number): number {
  const swell = length * 0.8;
  if (frame <= swell) return Math.sin((frame / swell) * Math.PI);
  return 1 - ((frame - swell) / (length * 0.2)) ** 2;
}

/** Brightness of an effect at frame `index` of a block that is `length` frames long. */
function generateEffectData(
  effectId: number,
  brightness: number,
  index: number,
  length: number
): number {
  const frame = index + 1;

  switch (effectId) {
    case 0:
      return brightness;
    case 1:
      return round(brightness * Math.sin((Math.PI * frame) / length));
    case 2:
      return round((brightness / length) * frame);
    case 3:
      return round(brightness - (brightness / length) * index);
    case 4: {
      const half = Math.max(1, Math.floor(length / 2));
      const step = brightness / half;
      return Math.max(0, round(frame <= half ? step * frame : brightness - step * (frame - half)));
    }
    case 5:
      return frame % 30 < 15 ? brightness : 0;
    case 6: {
      const chance = Math.random();
      if (chance > 0.9) return kMaxBrightness;
      if (chance <= 0.5) return 0;
      return round(brightness * Math.sin((Math.PI * chance * frame) / length));
    }
    case 7:
      return round(brightness * heartbeat(frame, length));
    case 8: {
      const chance = Math.random();
      if (chance > 0.8) return kMaxBrightness;
      if (chance > 0.6) return 0;
      return round(brightness * (0.5 + Math.random() * 0.5));
    }
    case 9:
      return frame % 4 < 2 ? brightness : 0;
    case 10:
      return Math.round(brightness * pulseEnd(frame, length));
    case 11:
      return frame % Math.floor(1000 / kTimeStepMilis) < 5 ? brightness : 0;
    default:
      return kMaxBrightness;
  }
}

export function buildEffectData(effectId: number, brightness: number, durationMilis: number) {
  const length = msToFrame(durationMilis);
  return Array.from({ length }, (_, i) => generateEffectData(effectId, brightness, i, length));
}
