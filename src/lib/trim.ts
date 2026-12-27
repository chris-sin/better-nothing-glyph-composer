import { clamp } from './math';

/** The part of a song to keep, in seconds. */
export type Range = { start: number; end: number };
export type TrimPart = 'start' | 'end' | 'whole';

/** A part can't get shorter than this, unless the song is. */
const kMinLength = 1;

/** Moves one end, or the whole part, by `seconds`, as far as the song allows. */
export function moveTrim({ start, end }: Range, part: TrimPart, seconds: number, duration: number) {
  const min = Math.min(kMinLength, duration);
  if (part === 'start') return { start: clamp(start + seconds, 0, end - min), end };
  if (part === 'end') return { start, end: clamp(end + seconds, start + min, duration) };
  const shift = clamp(seconds, -start, duration - end);
  return { start: start + shift, end: end + shift };
}

/** A part of `length` seconds that begins at `start`, or earlier if the song ends too soon. */
export function takePart(start: number, length: number, duration: number): Range {
  const from = clamp(start, 0, Math.max(0, duration - length));
  return { start: from, end: Math.min(duration, from + length) };
}
