import { useEffect, useMemo, useRef, useState } from 'react';
import { showError } from '@/lib/notify';
import { drawAllFrames } from '../effects';
import type { AudioAnalysis } from '../lib/audio_analysis';
import { loadContent } from '../lib/cover_file';
import { createFrame, type Frame, type Matrix } from '../lib/matrix';
import { type Media, wait } from '../lib/media';
import { findEffect, paramsOf, type Show, usesOf } from '../lib/show';
import { useJob } from './use_job';

/** Waits for a slider to rest before drawing everything again. */
const REDRAW_DELAY_MS = 300;

interface Drawn {
  analysis: AudioAnalysis;
  effectId: string;
  matrix: Matrix;
  frames: Frame[];
}

/** The frames without drawings: from the effect, the video, or dark. Draws them again if needed. */
export function useEffectFrames(media: Media | null, show: Show, matrix: Matrix) {
  const { progress, run, cancel } = useJob();
  const [drawn, setDrawn] = useState<Drawn | null>(null);
  const last = useRef<Drawn | null>(null);

  const effect = findEffect(show.effectId);
  const analysis = media?.analysis;
  const source = media?.source;
  const settings = effect && JSON.stringify(paramsOf(show, effect));
  const { text, cover } = effect ? usesOf(effect, show) : { text: '', cover: null };

  useEffect(() => {
    if (!effect || !settings || !analysis || !source) return cancel();
    const isTuning =
      last.current?.analysis === analysis &&
      last.current.effectId === effect.id &&
      last.current.matrix === matrix;
    void run(
      async (job) => {
        await wait(isTuning ? REDRAW_DELAY_MS : 0, job.signal);
        const content = await loadContent(effect, text, cover ?? source);
        const params = JSON.parse(settings);
        const frames = await drawAllFrames(effect, params, content, analysis, matrix, job);
        last.current = { analysis, effectId: effect.id, matrix, frames };
        setDrawn(last.current);
      },
      (error) => {
        console.error(`Could not draw ${effect.name}:`, error);
        showError('Could not draw this effect', 'Please try another one.');
      }
    );
  }, [effect, settings, analysis, source, text, cover, matrix, run, cancel]);

  const frames = useMemo(() => {
    const length = analysis?.length ?? 0;
    const isDrawn = effect && drawn?.analysis === analysis && drawn?.matrix === matrix;
    if (isDrawn) return drawn!.frames;
    const own = !effect && media?.matrix === matrix ? media.frames : undefined;
    const dark = createFrame(matrix);
    return Array.from({ length }, (_, i) => own?.[i] ?? dark);
  }, [analysis, effect, drawn, matrix, media]);

  return { frames, progress };
}
