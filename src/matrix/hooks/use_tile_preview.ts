import { type RefObject, useEffect } from 'react';
import type { Effect } from '../effects/effect';
import type { EffectParams } from '../effects/params';
import { createPreview } from '../effects/preview';
import type { AudioAnalysis } from '../lib/audio_analysis';
import { loadContent } from '../lib/cover_file';
import { CLIP_FPS, type ClipRecorder } from '../lib/effect_clips';
import type { Frame, Matrix } from '../lib/matrix';
import { applyToneMap } from '../lib/display_settings';
import { paintMatrix } from '../lib/paint_matrix';

/** What the previews of all effects have in common. */
export interface PreviewSource {
  analysis: AudioAnalysis;
  recordClip: ClipRecorder;
  matrix: Matrix;
  text: string;
  coverFile: File;
  toneMap: number[];
  /** Follows the playing song instead of showing a recorded loop. */
  isLive: boolean;
  currentFrame: () => number;
}

type FrameNow = () => Frame;

async function openPreview(
  effect: Effect,
  params: EffectParams,
  source: PreviewSource,
  signal: AbortSignal
): Promise<FrameNow> {
  const { analysis, matrix, recordClip, text, coverFile, isLive, currentFrame } = source;
  const content = await loadContent(effect, text, coverFile);
  if (isLive) {
    const frameAt = createPreview(effect, params, content, analysis, matrix);
    return () => frameAt(currentFrame());
  }
  const clip = await recordClip(effect, params, content, signal);
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return () => clip[clip.length >> 1];
  }
  return () => clip[Math.floor((performance.now() / 1000) * CLIP_FPS) % clip.length];
}

/** Keeps drawing an effect on the canvas, but only while it is on screen. */
export function useTilePreview(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  effect: Effect,
  params: EffectParams,
  source: PreviewSource
) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let showing = new AbortController();

    const show = async ({ signal }: AbortController) => {
      const frameNow = await openPreview(effect, params, source, signal);
      let painted: Frame | undefined;
      const paint = () => {
        if (signal.aborted) return;
        const frame = frameNow();
        if (frame !== painted) {
          const { toneMap, matrix } = source;
          paintMatrix(canvas, applyToneMap(frame, toneMap, matrix), matrix);
        }
        painted = frame;
        requestAnimationFrame(paint);
      };
      paint();
    };

    const observer = new IntersectionObserver((entries) => {
      showing.abort();
      if (!entries.at(-1)?.isIntersecting) return;
      const current = (showing = new AbortController());
      show(current).catch((error) => {
        if (!current.signal.aborted) console.error(`Could not preview ${effect.name}:`, error);
      });
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      showing.abort();
    };
  }, [canvasRef, effect, params, source]);
}
