import { type Field, hasLed } from '../../draw/field';
import { clamp, hash01, ringAt, soft } from '../../draw/math';
import { CENTER, FPS, MATRIX_SIZE, type Pixel, PIXELS } from '../../lib/matrix';
import type { MusicPulse } from '../../sync/music_pulse';
import { defineEffect, type Effect } from '../effect';
import { createGlances } from '../glances';
import {
  choice,
  type EffectParam,
  type EffectParams,
  percent,
  range,
  type SharedDefaults,
  type SharedParam
} from '../params';
import { closeLids, type Lids } from './lids';

export const pupil = (initial: number) => percent('Pupil size', initial);
export const spin = (initial: number) => range('Spin', -1, 1, initial);
export const gaze = (initial: number) => percent('Look around', initial);
export const whirl = (initial: number) => percent('Beat whirl', initial, 'music');

/** The settings that every eye has. */
const eyeParams = (initial: EyeDefaults) => ({
  rim: percent('Rim', initial.rim),
  iris: percent('Iris fill', initial.iris, 'shape', [0, 0.4]),
  pupilStyle: choice('Pupil', ['Solid', 'Ring', 'Hidden'], 0),
  dilate: percent('Pupil reacts', initial.dilate, 'music'),
  blink: percent('Blink on beats', initial.blink, 'music'),
  lidCurve: { ...percent('Lid curve', 0.5), needs: 'blink' },
  lidStyle: {
    ...choice('Lids close', ['Top and bottom', 'From the sides'], 0),
    needs: 'blink'
  },
  blinkStyle: { ...choice('Blink', ['Lids', 'Squash'], 0), needs: 'blink' },
  nerves: percent('Nerves', 0, 'music')
});
interface EyeDefaults {
  rim: number;
  iris: number;
  dilate: number;
  blink: number;
}
type EyeParam = keyof ReturnType<typeof eyeParams> | SharedParam;
type EyeParams = EffectParams<EyeParam> &
  Partial<EffectParams<'pupil' | 'spin' | 'gaze' | 'whirl'>>;

/** A pixel as seen from the middle of the eye, which moves when it looks around. */
export interface EyePixel {
  dx: number;
  dy: number;
  distance: number;
  angle: number;
}

/** The state of the eye in one frame, for drawing its pattern. */
export interface Eye {
  /** Level of the followed sound. */
  level: number;
  pulse: number;
  pupilRadius: number;
  /** Direction of a turning pattern. */
  turned: number;
}

interface EyeDrawing {
  pattern: (pixel: EyePixel, pupilLevel: number) => number;
  /** For pupils that are not round. */
  pupil?: (pixel: EyePixel) => number;
}

interface EyeEffect<Name extends string> extends Pick<Effect, 'id' | 'name' | 'description'> {
  shared: SharedDefaults;
  eye: EyeDefaults;
  params: Record<Name, EffectParam>;
  start: (params: EffectParams<Name | EyeParam>) => (eye: Eye, music: MusicPulse) => EyeDrawing;
}

export const defineEyeEffect = <Name extends string>({
  eye: defaults,
  params,
  start,
  ...effect
}: EyeEffect<Name>): Effect =>
  defineEffect({
    ...effect,
    params: { ...(params as Record<string, EffectParam>), ...eyeParams(defaults) },
    start: (p) => {
      const all = p as EyeParams & typeof p;
      const move = createEyeMovement(all);
      const drawPattern = start(p as EffectParams<Name | EyeParam>);
      return (music, field) => {
        const { eye, x, y, lid } = move(music);
        paintEye(field, all, eye, x, y, drawPattern(eye, music));
        const lids: Lids = {
          closed: lid,
          curve: all.lidCurve,
          fromSides: all.lidStyle === 1,
          squash: all.blinkStyle === 1
        };
        closeLids(field, lids);
      };
    }
  });

function createEyeMovement({ pupil = 0.5, spin = 0, gaze = 0, whirl = 0, ...p }: EyeParams) {
  const glance = createGlances({ reach: 2.8 * gaze, minHold: 30, maxHold: 120, seed: 13 });
  const minBlinkGap = Math.floor((4 - 3 * p.blink) * FPS);
  let [turned, push, lid, sinceBlink] = [0, 0, 0, Infinity];
  let isClosing = false;

  return (music: MusicPulse) => {
    const { drive: level, pulse, hit, beats, treble, frame } = music;
    if (hit) push += whirl * 2.4;
    push *= 0.93;
    const direction = spin < 0 ? -1 : 1;
    turned += (spin * (1 + 1.4 * level) + direction * push) / FPS;

    sinceBlink++;
    const blinks = hash01(beats, 5) < 0.4 + 0.6 * p.blink;
    if (p.blink > 0 && hit && sinceBlink > minBlinkGap && blinks) {
      isClosing = true;
      sinceBlink = 0;
    }
    // Closes in about 80 ms and opens in 170 ms, like a real eye.
    lid = clamp(lid + (isClosing ? 0.21 : -0.1));
    if (lid === 1) isClosing = false;

    const [lookX, lookY] = glance(music);
    const tremble = (seed: number) => (hash01(frame, seed) - 0.5) * p.nerves * treble * 1.2;
    const pupilRadius =
      (1.3 + pupil * 1.8) * (0.8 + 0.6 * p.dilate * level + 0.12 * p.dilate * pulse);
    const eye: Eye = { level, pulse, pupilRadius, turned };
    return { eye, x: lookX + tremble(3), y: lookY + tremble(4), lid };
  };
}

const PUPILS = [
  (distance: number, radius: number) => soft(radius, distance),
  (distance: number, radius: number) => ringAt(distance, radius, 0.9),
  () => 0
];

/** LEDs at the edge of the matrix. */
const EDGE = PIXELS.map(
  ({ col, row }) =>
    ![-1, 1].every((offset) => hasLed(col + offset, row) && hasLed(col, row + offset))
);

function paintEye(
  field: Field,
  { rim, iris, pupilStyle, contrast }: EyeParams,
  { level, pupilRadius }: Eye,
  lookX: number,
  lookY: number,
  { pattern, pupil }: EyeDrawing
): void {
  const look = Math.hypot(lookX, lookY);
  // An eye that looks aside turns away, so it appears narrower in that direction.
  const narrowing = 1 + (0.35 * look) / 2.8;
  const irisLevel = iris * (0.7 + 0.3 * level);
  // High contrast would break up a soft rim, so it then becomes whole LEDs.
  const crispness = clamp((contrast - 0.6) / 0.25);

  field.paint((pixel: Pixel) => {
    const [dx, dy] = [pixel.col - CENTER - lookX, pixel.row - CENTER - lookY];
    const distance =
      look > 1e-6
        ? Math.hypot(
            ((dx * lookX + dy * lookY) / look) * narrowing,
            (dy * lookX - dx * lookY) / look
          )
        : Math.hypot(dx, dy);
    const seen = { dx, dy, distance, angle: Math.atan2(dy, dx) };
    const pupilLevel = pupil?.(seen) ?? PUPILS[pupilStyle](distance, pupilRadius);
    const inside = soft(CENTER - 1.3, pixel.distance, 1);
    const softRim = ringAt(pixel.distance, CENTER - 0.4, 1);
    const crispRim = Number(EDGE[pixel.row * MATRIX_SIZE + pixel.col]);
    return Math.max(
      (softRim + (crispRim - softRim) * crispness) * rim * (0.6 + 0.4 * level),
      Math.max(irisLevel, pupilLevel, pattern(seen, pupilLevel)) * inside
    );
  });
}
