import type { AudioAnalysis } from '../lib/audio_analysis';
import type { Frame, Matrix } from '../lib/matrix';
import { type Effect, type EffectContent, startEffect, WARM_UP_FRAMES } from './effect';
import type { EffectParams } from './params';

/** Draws single frames for a live preview. Effects need their frames in order, so a jump restarts. */
export function createPreview(
  effect: Effect,
  params: EffectParams,
  content: EffectContent,
  analysis: AudioAnalysis,
  matrix: Matrix
) {
  const start = () => startEffect(effect, params, content, matrix);
  let drawNext = start();
  let nextIndex = 0;
  let frame: Frame;

  return (index: number): Frame => {
    const isShown = index === nextIndex - 1;
    if (isShown) return frame;
    if (index < nextIndex || index > nextIndex + WARM_UP_FRAMES) {
      drawNext = start();
      nextIndex = Math.max(0, index - WARM_UP_FRAMES);
    }
    while (nextIndex <= index) frame = drawNext(analysis[nextIndex++]);
    return frame;
  };
}
