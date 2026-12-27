import { EFFECTS } from '../effects';
import type { Drawing } from './drawings';
import type { Matrix } from './matrix';
import type { Show } from './show';

/** The show without the picture, which stays on the computer it came from. */
type Saved = Omit<Show, 'drawings' | 'cover'> & {
  size: number;
  /** A drawing is written once for all the frames it lasts. */
  drawings: { from: number; to: number; pixels: number[] }[];
};

export function saveProject(show: Show, { size }: Matrix): string {
  const { drawings, ...rest } = show;
  const runs: Saved['drawings'] = [];
  let last: Drawing | undefined;
  for (const [frame, drawing] of [...drawings].sort(([a], [b]) => a - b)) {
    const run = runs.at(-1);
    if (run && drawing === last && run.to === frame) run.to++;
    else runs.push({ from: frame, to: frame + 1, pixels: [...drawing] });
    last = drawing;
  }
  return JSON.stringify({ ...rest, cover: undefined, size, drawings: runs });
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isParams = (value: unknown) =>
  isObject(value) && Object.values(value).every((level) => Number.isFinite(level));
const isPicture = (value: unknown) =>
  isObject(value) &&
  ['brightness', 'contrast', 'gamma', 'threshold'].every((key) => Number.isFinite(value[key]));

const isRun = (value: unknown, pixelCount: number): value is Saved['drawings'][number] =>
  isObject(value) &&
  Number.isInteger(value.from) &&
  Number.isInteger(value.to) &&
  (value.from as number) >= 0 &&
  (value.to as number) - (value.from as number) < 1e6 &&
  Array.isArray(value.pixels) &&
  value.pixels.length === pixelCount &&
  value.pixels.every((level) => Number.isInteger(level) && level >= -1 && level <= 255);

/** Reads a project file, which people may have edited by hand. Throws a reason to show them. */
export function readProject(json: string, { size, pixels }: Matrix): Partial<Show> {
  const invalid = new Error('This is not a project of this editor.');
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw invalid;
  }
  if (!isObject(data) || !Array.isArray(data.drawings) || !isObject(data.picture)) throw invalid;
  if (data.size !== size) throw new Error('It was made for a phone with another matrix.');
  const isValid =
    (data.effectId === null || EFFECTS.some(({ id }) => id === data.effectId)) &&
    isObject(data.paramsByEffect) &&
    Object.values(data.paramsByEffect).every(isParams) &&
    isParams(data.commonParams) &&
    typeof data.text === 'string' &&
    isPicture(data.picture.effect) &&
    isPicture(data.picture.video) &&
    data.drawings.every((run) => isRun(run, pixels.length));
  if (!isValid) throw invalid;

  const { effectId, paramsByEffect, commonParams, text, picture, hidesEffect } =
    data as unknown as Saved;
  const drawings = new Map<number, Drawing>();
  for (const { from, to, pixels: levels } of data.drawings as Saved['drawings']) {
    const drawing = Int16Array.from(levels);
    for (let frame = from; frame < to; frame++) drawings.set(frame, drawing);
  }
  return {
    effectId,
    paramsByEffect,
    commonParams,
    text,
    picture,
    hidesEffect: !!hidesEffect,
    drawings
  };
}
