import { createLetterRain } from '../draw/letter_rain';
import { clamp, sampleAt } from '../draw/math';
import { FPS } from '../lib/matrix';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import { defineEffect, type Effect } from './effect';
import { choice, count, percent, range, toggle } from './params';

const ROWS_PER_SECOND = 14;

interface RainDefinition extends Pick<Effect, 'id' | 'name' | 'description' | 'shows'> {
  asLetters: boolean;
  followsBands: boolean;
}

/** Streams that fall faster and brighter with the music, with a push on every hit. */
export const defineRain = ({ asLetters, followsBands, ...effect }: RainDefinition) =>
  defineEffect({
    ...effect,
    fitsAnySize: true,
    shared: { follow: BEAT, fade: 300 },
    params: {
      size: choice('Drops', ['Letters', 'Dots'], asLetters ? 0 : 1),
      order: choice('Letters', ['Mixed', 'Spelled']),
      density: percent('Streams', 0.65, 'shape', [0.2, 1]),
      trail: count('Trail', 1, 8, 4),
      speed: range('Speed', 0.3, 2.5, 1, { format: (value) => `${value.toFixed(2)}×` }),
      spectrum: toggle('Columns follow their band', followsBands, 'music'),
      burst: percent('Push on hits', 0.5, 'music')
    },
    start: (p, { text }, size) => {
      if (effect.shows === 'text' && !text.trim()) return () => {};
      const { columns, drawColumn } = createLetterRain({
        size,
        text: effect.shows === 'text' ? text : '',
        asLetters: p.size === 0,
        isSpelled: p.order === 1,
        density: p.density,
        trail: p.trail
      });
      const fallen = new Float64Array(columns);
      return ({ bands, drive, pulse, reacting }, field) => {
        fallen.forEach((_, column) => {
          const band = sampleAt(bands, (column + 0.5) / columns);
          const strength = clamp(p.spectrum ? band : drive);
          fallen[column] +=
            (p.speed * ROWS_PER_SECOND * (0.3 + 1.2 * strength)) / FPS + p.burst * pulse * 0.8;
          const level = reacting ? 0.25 + 0.45 * strength + 0.3 * pulse : 1;
          drawColumn(field, column, fallen[column], level);
        });
      };
    }
  });
