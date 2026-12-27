import type { Cover } from '../draw/cover';
import { Field } from '../draw/field';
import { createShrink } from '../draw/shrink';
import type { AudioMoment } from '../lib/audio_analysis';
import { DESIGN, type Frame, type Matrix } from '../lib/matrix';
import { createFlashLimit } from '../sync/flash_limit';
import { createLook } from '../sync/look';
import type { MusicPulse } from '../sync/music_pulse';
import { createMusicSync } from '../sync/music_sync';
import { createTransitions } from '../sync/transition';
import {
  type EffectParam,
  type EffectParams,
  type SharedDefaults,
  type SharedParam,
  sharedParams,
  initialValues
} from './params';

/** What the user can add to an effect besides its settings. */
export interface EffectContent {
  /** For effects that show text. */
  text: string;
  /** For effects that show the album art. */
  cover: Cover;
}

/** Draws one frame onto a black field. Called once per frame in order, so it may remember things. */
export type Draw = (music: MusicPulse, field: Field) => void;

export interface Effect {
  id: string;
  name: string;
  description: string;
  params: Record<string, EffectParam>;
  shows?: keyof EffectContent;
  /** Draws at the size of the phone's own matrix instead of being shrunk to it, which blurs letters. */
  fitsAnySize?: boolean;
  /** Exponent that darkens the dim parts of the drawing; 1 or more. */
  curve: number;
  /** Prepares a run from the first frame, on a field of `size` pixels. */
  start: (params: EffectParams<string>, content: EffectContent, size: number) => Draw;
}

interface EffectDefinition<Name extends string> extends Omit<Effect, 'params' | 'start' | 'curve'> {
  shared: SharedDefaults;
  params: Record<Name, EffectParam>;
  start: (params: EffectParams<Name | SharedParam>, content: EffectContent, size: number) => Draw;
}

/** Adds the shared settings, and checks that `start` only uses settings that exist. */
export function defineEffect<Name extends string>({
  shared,
  params,
  ...effect
}: EffectDefinition<Name>): Effect {
  const all: Record<string, EffectParam> = { ...params, ...sharedParams(shared) };
  for (const [name, param] of Object.entries(all)) {
    if (param.group === 'music' && name !== 'react') all[name] = { needs: 'react', ...param };
  }
  return { ...effect, curve: shared.curve ?? 1, params: all } as Effect;
}

export const defaultParams = (effect: Effect): EffectParams => initialValues(effect.params);

/** Enough for the levels, the beat and most trails to settle when starting in mid-song. */
export const WARM_UP_FRAMES = 90;

/**
 * Returns a function that draws the next frame each time it is called. The In and Out animations
 * only play if the number of frames is given.
 */
export function startEffect(
  effect: Effect,
  params: EffectParams,
  content: EffectContent,
  matrix: Matrix,
  frameCount?: number
) {
  const shared = params as EffectParams<SharedParam>;
  const followMusic = createMusicSync(shared);
  const applyLook = createLook(shared, effect.curve);
  const applyTransitions = frameCount && createTransitions(shared, frameCount, matrix);
  const limitFlashes = createFlashLimit(matrix);
  const canvas = effect.fitsAnySize ? matrix : DESIGN;
  const draw = effect.start(params, content, canvas.size);
  const field = new Field(canvas);
  const shrink = canvas !== matrix && createShrink(canvas, matrix);
  const levels = shrink ? new Float32Array(matrix.pixels.length) : field.levels;
  let frame = 0;

  return (moment: AudioMoment): Frame => {
    field.levels.fill(0);
    draw(followMusic(frame, moment), field);
    if (shrink) shrink(field.levels, levels);
    applyLook(levels);
    if (applyTransitions) applyTransitions(levels, frame);
    limitFlashes(levels);
    frame++;
    return Uint8ClampedArray.from(levels, (level) => level * 255);
  };
}
