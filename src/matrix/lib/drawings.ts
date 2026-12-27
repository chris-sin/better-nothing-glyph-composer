import type { Matrix } from './matrix';

/** Pixels drawn by hand, from 0 (dark) to 255. The effect shows through where it is `CLEAR`. */
export type Drawing = Int16Array;
export const CLEAR = -1;

/**
 * Drawings by frame number. A drawing that lasts longer is the same object on several frames.
 * Never change a drawing in place, because undo relies on that.
 */
export type Drawings = ReadonlyMap<number, Drawing>;

/** Frames from `from` up to but not including `to`. */
export interface Span {
  from: number;
  to: number;
}

export const blankDrawing = ({ pixels }: Matrix): Drawing =>
  new Int16Array(pixels.length).fill(CLEAR);

const isBlank = (drawing: Drawing) => drawing.every((level) => level === CLEAR);

/** Puts a drawing on every frame of the span, or removes what is there. */
export function setDrawing(drawings: Drawings, { from, to }: Span, drawing?: Drawing): Drawings {
  const next = new Map(drawings);
  for (let frame = from; frame < to; frame++) {
    if (drawing && !isBlank(drawing)) next.set(frame, drawing);
    else next.delete(frame);
  }
  return next;
}

/** The drawings of a span, counted from its start, to paste them elsewhere. */
export const copySpan = (drawings: Drawings, { from, to }: Span): (Drawing | undefined)[] =>
  Array.from({ length: to - from }, (_, i) => drawings.get(from + i));

/** Puts copied drawings back from `start` on, as far as there are frames. */
export function pasteAt(
  drawings: Drawings,
  copied: (Drawing | undefined)[],
  start: number,
  frameCount: number
): Drawings {
  const next = new Map(drawings);
  copied.forEach((drawing, i) => {
    if (start + i >= frameCount) return;
    if (drawing) next.set(start + i, drawing);
    else next.delete(start + i);
  });
  return next;
}

/** Adds a drawing to the levels of the effect, or shows it on black. */
export const addDrawing = (levels: number[], drawing: Drawing | undefined, hidesEffect: boolean) =>
  drawing
    ? levels.map((level, i) => (drawing[i] !== CLEAR ? drawing[i] : hidesEffect ? 0 : level))
    : levels;

/** Makes the effect faint, so that a drawing stands out from it while drawing. */
export const dimEffect = (levels: number[], drawing: Drawing | undefined) =>
  levels.map((level, i) => (drawing && drawing[i] !== CLEAR ? level : level * 0.12));

/** Stretches of frames with a drawing, to mark them on the song. */
export function drawnSpans(drawings: Drawings): Span[] {
  const spans: Span[] = [];
  for (const frame of [...drawings.keys()].sort((a, b) => a - b)) {
    const last = spans.at(-1);
    if (last?.to === frame) last.to++;
    else spans.push({ from: frame, to: frame + 1 });
  }
  return spans;
}
