import type { Field } from '../../draw/field';
import { clamp, createSteadyRounding, Spring, TAU } from '../../draw/math';
import { art, cutRect, drawBall, drawPixelLine, fillRect } from '../../draw/pixel_art';
import { CENTER, MATRIX_SIZE } from '../../lib/matrix';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import { defineEffect } from '../effect';
import { count, percent, toggle } from '../params';

const shared = { follow: BEAT, fade: 260, curve: 1.2 };
const DIM = 100 / 255;
/** Rows above the horizon that are cut out of the sun, from the top down. */
const STRIPES = [[11], [7], [4], [1, 2]];
const GRID_LINES = 3;

const onBeat = (pulse: number) => 0.7 + 0.3 * pulse;

/** A sun that sets behind the horizon, `sunk` pixels lower. */
function drawSunset(
  field: Field,
  { horizon, sunk, bass, level }: { horizon: number; sunk: number; bass: number; level: number }
): void {
  drawBall(field, 19, horizon - 5 + sunk, level);
  cutRect(field, 0, horizon, MATRIX_SIZE, MATRIX_SIZE - horizon);
  // Loud bass fills the top stripe.
  for (const row of STRIPES.slice(bass).flat()) cutRect(field, 0, horizon - row, MATRIX_SIZE);
}

export const synthwaveSun = defineEffect({
  id: 'synthwave',
  name: 'Synthwave sun',
  description:
    'A striped sun over a neon grid that rolls towards you on the beat; bass parts the stripes',
  shared,
  params: {
    horizon: count('Horizon', -3, 5, 2),
    lines: count('Grid lines', 3, 9, 5),
    dip: percent('Dip on drops', 0.5, 'music')
  },
  start: (p) => {
    const horizon = 13 + p.horizon;
    const depth = MATRIX_SIZE - 1 - horizon;
    const dip = new Spring(0, 0.15, 0.75);
    const [roundDip, roundBass] = [createSteadyRounding(), createSteadyRounding()];
    return ({ hit, bass, pulse, phase }, field) => {
      if (hit) dip.kick(4 * p.dip);
      const level = onBeat(pulse);
      const sunk = clamp(roundDip(dip.step()), 0, 2);
      drawSunset(field, { horizon, sunk, bass: clamp(roundBass(bass)), level });
      for (let i = 0; i < p.lines; i++) {
        const offset = i - (p.lines - 1) / 2;
        const [x0, x1] = [3, 3 + (depth - 1) * 0.7].map((x) => Math.round(CENTER + offset * x));
        drawPixelLine(field, x0, horizon + 1, x1, MATRIX_SIZE - 1, DIM);
      }
      fillRect(field, 0, horizon, MATRIX_SIZE, 1, level);
      for (let line = 0; line < GRID_LINES; line++) {
        // Slow in the distance and fast up close.
        const nearness = ((phase + line) / GRID_LINES) ** 1.5;
        const y = horizon + Math.floor(nearness * (depth + 1));
        if (y > horizon + 1) fillRect(field, 0, y, MATRIX_SIZE, 1, level);
      }
    };
  }
});

/** Seen from behind: '#' is the body, 'o' a tail light and '-' dark glass. */
const CAR = art(`
  .....#######.....
  ....#-------#....
  ...#---------#...
  ..#############..
  #################
  #ooooo-----ooooo#
  #ooooo-----ooooo#
  #################
  ..###.......###..
`);

export const sunsetDrive = defineEffect({
  id: 'sunset-drive',
  name: 'Sunset drive',
  description:
    'A low car drives into a big striped sun; its tail lights flare and it hops on the beat',
  shared,
  params: {
    sway: percent('Sway', 0.5),
    road: toggle('Horizon line', true),
    bounce: percent('Bounce on hits', 0.6, 'music')
  },
  start: (p) => {
    const horizon = 17;
    const hop = new Spring(0, 0.2, 0.7);
    const [roundHop, roundSway, roundBass] = Array.from({ length: 3 }, createSteadyRounding);
    return ({ hit, bass, pulse, frame }, field) => {
      if (hit) hop.kick(1.8 * p.bounce);
      drawSunset(field, {
        horizon,
        sunk: 0,
        bass: clamp(roundBass(bass)),
        level: onBeat(pulse)
      });
      if (p.road) fillRect(field, 0, horizon, MATRIX_SIZE, 1, DIM);

      const left = 4 + roundSway(p.sway * 3 * Math.sin((frame * TAU) / 300));
      const top = 14 - clamp(roundHop(hop.step()), 0, 2);
      const body = CAR.flatMap((row, y) =>
        [...row].flatMap((part, x) => (part === '.' ? [] : [{ x: left + x, y: top + y, part }]))
      );
      // A dark edge keeps the car clear of the sun.
      for (const { x, y } of body) cutRect(field, x - 1, y - 1, 3, 3);
      for (const { x, y, part } of body) {
        if (part !== '-') field.put(x, y, part === 'o' ? 0.6 + 0.4 * pulse : DIM);
      }
    };
  }
});
