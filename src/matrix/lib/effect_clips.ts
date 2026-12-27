import type { Cover } from '../draw/cover';
import { type Effect, type EffectContent, startEffect, WARM_UP_FRAMES } from '../effects/effect';
import type { EffectParams } from '../effects/params';
import type { AudioAnalysis } from './audio_analysis';
import { FPS, type Frame, type Matrix } from './matrix';
import { wait } from './media';

export const CLIP_SECONDS = 5;
/** Clips hold every second frame, which is enough for a small preview. */
export const CLIP_FPS = FPS / 2;
const FRAMES_PER_BATCH = 30;

/** First frame of the loudest few seconds, where an effect has most to react to. */
export function findHighlight(analysis: AudioAnalysis, length = CLIP_SECONDS * FPS): number {
  let sum = 0;
  let best = { sum: -1, start: 0 };
  analysis.forEach(({ level }, index) => {
    sum += level - (analysis[index - length]?.level ?? 0);
    const start = index - length + 1;
    if (start >= 0 && sum > best.sum + 1e-6) best = { sum, start };
  });
  return best.start;
}

/**
 * Draws a short loop of an effect ahead of time, so that showing it costs almost nothing.
 * Recordings wait for each other, which keeps the page responsive.
 */
export function createClipRecorder(analysis: AudioAnalysis, matrix: Matrix) {
  const start = findHighlight(analysis);
  const warmUp = Math.min(start, WARM_UP_FRAMES);
  const moments = analysis.slice(start - warmUp, start + CLIP_SECONDS * FPS);
  /** The latest clip of each effect. */
  const clips = new Map<string, { settings: string; cover: Cover; frames: Frame[] }>();
  let queue: Promise<unknown> = Promise.resolve();

  const draw = async (
    effect: Effect,
    params: EffectParams,
    content: EffectContent,
    signal: AbortSignal
  ) => {
    const drawNext = startEffect(effect, params, content, matrix);
    const frames: Frame[] = [];
    for (const [index, moment] of moments.entries()) {
      if (index % FRAMES_PER_BATCH === 0) await wait(0, signal);
      const frame = drawNext(moment);
      if (index >= warmUp && (index - warmUp) % (FPS / CLIP_FPS) === 0) frames.push(frame);
    }
    return frames;
  };

  /** Rejects if aborted. */
  return (
    effect: Effect,
    params: EffectParams,
    content: EffectContent,
    signal: AbortSignal
  ): Promise<Frame[]> => {
    const recording = queue.then(async () => {
      signal.throwIfAborted();
      const settings = JSON.stringify([params, content.text]);
      const known = clips.get(effect.id);
      if (known?.settings === settings && known.cover === content.cover) return known.frames;
      const frames = await draw(effect, params, content, signal);
      clips.set(effect.id, { settings, cover: content.cover, frames });
      return frames;
    });
    queue = recording.catch(() => undefined);
    return recording;
  };
}

export type ClipRecorder = ReturnType<typeof createClipRecorder>;
