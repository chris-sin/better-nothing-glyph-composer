import { useMemo } from 'react';
import { EFFECTS } from '../../effects';
import { useDebounced } from '../../hooks/use_debounced';
import type { MatrixEditor } from '../../hooks/use_matrix_editor';
import { createToneMap } from '../../lib/display_settings';
import { createClipRecorder } from '../../lib/effect_clips';
import { paramsOf } from '../../lib/show';

const SETTINGS_DELAY_MS = 500;

/** What the previews need. Stays the same object while nothing they show changes. */
export function useTileSource(editor: MatrixEditor, wantsLive: boolean) {
  const { media, canPlay, show, matrix, playback } = editor;
  const isLive = wantsLive && canPlay;
  const { paramsByEffect, commonParams, text, cover, picture } = show;
  const { analysis, source: song } = media ?? {};
  const { getFrame } = playback;

  const recordClip = useMemo(
    () => analysis && createClipRecorder(analysis, matrix),
    [analysis, matrix]
  );
  const chosen = useMemo(
    () => ({
      ...{ text, cover },
      toneMap: createToneMap(picture.effect),
      params: new Map(
        EFFECTS.map((effect) => [effect.id, paramsOf({ paramsByEffect, commonParams }, effect)])
      )
    }),
    [text, cover, picture.effect, paramsByEffect, commonParams]
  );
  const shown = useDebounced(chosen, SETTINGS_DELAY_MS);

  return useMemo(() => {
    if (!analysis || !recordClip || !song) return null;
    const { params, text, toneMap } = shown;
    const coverFile = shown.cover ?? song;
    return {
      params,
      source: {
        ...{ analysis, recordClip, matrix, isLive, text, coverFile, toneMap },
        currentFrame: getFrame
      }
    };
  }, [analysis, recordClip, song, matrix, isLive, shown, getFrame]);
}
