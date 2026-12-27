import type { GlyphStore } from './glyph_model';
import { blockEnd } from './blocks';

/** Beat lines closer together than this many pixels are of no use. */
const kMinLineDistance = 14;

export type Beats = { bpm: number; offset: number };

/** Milliseconds between beat lines: quarter beats when zoomed in, several beats when zoomed out. */
export function beatStep(bpm: number, zoom: number): number {
  const beat = 60_000 / bpm;
  const pixels = (beat / 1000) * zoom;
  for (const part of [0.25, 0.5]) if (pixels * part >= kMinLineDistance) return beat * part;
  let step = 1;
  while (pixels * step < kMinLineDistance) step *= 2;
  return beat * step;
}

/** Times worth lining up with: the ends of blocks that stay put, the playhead and the song's ends. */
export function getSnapPoints(items: GlyphStore, playhead: number, audioDuration: number) {
  const points = new Set([0, audioDuration, playhead]);
  for (const row of Object.values(items)) {
    for (const block of row) {
      if (block.isSelected) continue;
      points.add(block.startTimeMilis);
      points.add(blockEnd(block));
    }
  }
  return Float64Array.from(points).sort();
}

function nearestPoint(points: Float64Array, time: number): number {
  let [low, high] = [0, points.length];
  while (low < high) {
    const middle = (low + high) >> 1;
    if (points[middle] < time) low = middle + 1;
    else high = middle;
  }
  const [before, after] = [points[low - 1] ?? -Infinity, points[low] ?? Infinity];
  return time - before < after - time ? before : after;
}

export type SnapTargets = {
  points: Float64Array;
  /** Undefined while the beat grid is off. */
  beats?: { step: number; offset: number };
  /** How close a time must be to be pulled in, in milliseconds. */
  reach: number;
};

/** Returns how far to move so that one of `times` lines up, and where, or undefined. */
export function findSnap(times: number[], { points, beats, reach }: SnapTargets) {
  let best: { by: number; at: number } | undefined;
  for (const time of times) {
    const targets = [nearestPoint(points, time)];
    if (beats) {
      targets.push(Math.round((time - beats.offset) / beats.step) * beats.step + beats.offset);
    }
    for (const at of targets) {
      const by = at - time;
      if (at >= 0 && Math.abs(by) <= reach && Math.abs(by) < Math.abs(best?.by ?? Infinity)) {
        best = { by, at };
      }
    }
  }
  return best;
}
