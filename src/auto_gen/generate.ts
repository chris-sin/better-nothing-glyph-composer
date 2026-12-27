import { FPS, kMaxBrightness } from '@/lib/consts';
import type { GlyphStore } from '@/lib/glyph_model';
import {
  count,
  type EffectParam,
  type EffectParams,
  type ParamGroup,
  percent,
  range
} from '@/lib/params';

export type AutoInput<Name extends string = string> = {
  audioUrl: string;
  /** In milliseconds. */
  audioDuration: number;
  /** Zones that light up together. The zones are numbered from 0, without gaps. */
  ledGroups: number[][];
  /** The settings of the style. */
  values: EffectParams<Name>;
  beat: { bpm: number; offset: number };
  /** From 0 to 1, like `Math.random`. */
  random: () => number;
};

/** Brightness of every zone, for each frame. */
export type Rows = number[][];

export type AutoStyle = {
  name: string;
  hint: string;
  params: Record<string, EffectParam>;
} & (
  | { makeRows: (input: AutoInput) => Promise<Rows> }
  | { makeBlocks: (input: AutoInput) => Promise<GlyphStore> }
);

/** Checks that a style only reads settings that it has. */
export const defineStyle = <Name extends string>(
  style: { name: string; hint: string; params: Record<Name, EffectParam> } & (
    | { makeRows: (input: AutoInput<Name>) => Promise<Rows> }
    | { makeBlocks: (input: AutoInput<Name>) => Promise<GlyphStore> }
  )
) => style as unknown as AutoStyle;

const asMilis = (value: number) => `${value} ms`;
export const milis = (
  label: string,
  [min, max, initial]: [min: number, max: number, initial: number],
  group: ParamGroup,
  step = 10
) => range(label, min, max, initial, { group, step, format: asMilis });

export const kSensitivity = percent('Sensitivity', 0.5, 'music');
export const kOffset = milis('Earlier or later', [-200, 200, 0], 'music', 5);
export const kBrightness = percent('Brightness', 1, 'look', [0.1, 1]);
export const kVariation = count('Variation', 1, 50, 1);

/** What all styles that draw every frame have in common. */
export const frameParams = (fade: number) => ({
  sensitivity: kSensitivity,
  offset: kOffset,
  brightness: kBrightness,
  fade: percent('Fade', fade, 'look', [0, 0.98]),
  cutoff: percent('Dark below', 0, 'look', [0, 0.6])
});

/** Limits for a sensitivity from 0 to 1: 1 in the middle, higher if less should count. */
export const strictness = (sensitivity: number) => 2 * (1 - sensitivity);

export const milisToFrames = (time: number) => Math.round((time / 1000) * FPS);

/** Dims all light, and removes the weakest, which gives clear gaps between the flashes. */
export const finishRows = (rows: Rows, { brightness, cutoff }: EffectParams): Rows =>
  rows.map((row) =>
    row.map((value) =>
      value < cutoff * kMaxBrightness ? 0 : Math.min(kMaxBrightness, Math.round(value * brightness))
    )
  );
