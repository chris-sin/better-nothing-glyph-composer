import { defaultParams, type Effect } from '../effects/effect';
import { COMMON_PARAMS, type EffectParams } from '../effects/params';
import { EFFECTS } from '../effects';
import { applyToneMap, defaultDisplaySettings, type DisplaySettings } from './display_settings';
import { addDrawing, type Drawings } from './drawings';
import type { Frame, Matrix } from './matrix';

/** What the light comes from: an effect (or nothing), or the frames of a video. */
export type Source = 'effect' | 'video';

/** Everything the user decides about the light. Each change is a new object, for undo. */
export interface Show {
  /** Null for the opened video or imported light itself, or for darkness. */
  effectId: string | null;
  /** Only of effects whose settings were changed. */
  paramsByEffect: Record<string, EffectParams>;
  /** Kept when another effect is picked. */
  commonParams: EffectParams;
  /** Shared by all effects that show text. */
  text: string;
  /** Shown instead of the cover of the song. */
  cover: File | null;
  picture: Record<Source, DisplaySettings>;
  drawings: Drawings;
  /** Shows drawings on black instead of over the effect. */
  hidesEffect: boolean;
}

export const EMPTY_SHOW: Show = {
  effectId: null,
  paramsByEffect: {},
  commonParams: {},
  text: 'GLYPH',
  cover: null,
  picture: { effect: defaultDisplaySettings('audio'), video: defaultDisplaySettings('video') },
  drawings: new Map(),
  hidesEffect: false
};

export const findEffect = (id: string | null) => EFFECTS.find((effect) => effect.id === id);

export const paramsOf = (
  { paramsByEffect, commonParams }: Pick<Show, 'paramsByEffect' | 'commonParams'>,
  effect: Effect
): EffectParams => ({
  ...defaultParams(effect),
  ...paramsByEffect[effect.id],
  ...commonParams
});

export const changeParams = (show: Show, effect: Effect, params: EffectParams) => ({
  paramsByEffect: { ...show.paramsByEffect, [effect.id]: params },
  commonParams: Object.fromEntries(Object.keys(COMMON_PARAMS).map((name) => [name, params[name]]))
});

/** The parts of the content that an effect uses, so that other changes don't redraw it. */
export const usesOf = ({ shows }: Effect, { text, cover }: Show) => ({
  text: shows === 'text' ? text : '',
  cover: shows === 'cover' ? cover : null
});

type Look = { toneMap: number[]; matrix: Matrix } & Pick<Show, 'drawings' | 'hidesEffect'>;

/** Returns the final level (0-255) of every pixel at a frame, the same on screen and in the file. */
export const createLevels =
  (frames: Frame[], { toneMap, matrix, drawings, hidesEffect }: Look) =>
  (index: number): number[] =>
    addDrawing(applyToneMap(frames[index], toneMap, matrix), drawings.get(index), hidesEffect);
