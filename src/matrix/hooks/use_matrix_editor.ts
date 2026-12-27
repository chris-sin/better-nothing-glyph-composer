import { useMemo, useState } from 'react';
import { confirm } from '@/lib/confirm';
import { getDevice, type MatrixDeviceId } from '@/lib/devices';
import { sanitizeFilename } from '@/lib/ffmpeg_service';
import { showError } from '@/lib/notify';
import { createToneMap } from '../lib/display_settings';
import { exportLight, levelsToCsv } from '../lib/export_frames';
import { MATRICES } from '../lib/matrix';
import { createLevels, EMPTY_SHOW, findEffect, type Show, type Source } from '../lib/show';
import { useEffectFrames } from './use_effect_frames';
import { useMedia } from './use_media';
import { usePlayback } from './use_playback';
import { useUndoable } from './use_undoable';

/** What is seen first, so that the phone is never dark. */
const FIRST_EFFECT = 'ripple';

/** Everything the matrix editor knows and can do. Only the tour lets people play the demo. */
export function useMatrixEditor(phone: MatrixDeviceId, showsDemo: boolean) {
  const matrix = MATRICES[phone];
  const history = useUndoable<Show>({ ...EMPTY_SHOW, effectId: FIRST_EFFECT });
  const show = history.value;
  const [filename, setFilename] = useState('');
  const [exportState, setExportState] = useState<'idle' | 'saving' | 'done'>('idle');

  const {
    media,
    progress: openProgress,
    ...files
  } = useMedia(matrix, (opened) => {
    setFilename(sanitizeFilename(opened.name.replace(/\.[^.]+$/, '')));
    // Light that came with the file is what people want to see first.
    history.reset((all) => ({
      ...all,
      effectId: opened.frames ? null : (all.effectId ?? FIRST_EFFECT),
      cover: null
    }));
  });
  const { frames, progress: drawProgress } = useEffectFrames(media, show, matrix);
  const hasSong = media !== null && !media.isDemo;
  const canPlay = hasSong || (media !== null && showsDemo);
  const playback = usePlayback(canPlay ? media.audioFile : undefined, canPlay ? frames.length : 0);

  const source: Source = media?.kind === 'video' && !show.effectId ? 'video' : 'effect';
  const toneMap = useMemo(() => createToneMap(show.picture[source]), [show.picture, source]);
  const { drawings, hidesEffect } = show;
  const levelsAt = useMemo(
    () => createLevels(frames, { toneMap, matrix, drawings, hidesEffect }),
    [frames, toneMap, matrix, drawings, hidesEffect]
  );

  const canRemoveDrawings = async (title: string, action: string) =>
    drawings.size === 0 ||
    confirm({
      title,
      description: 'This removes your drawings. Save the project first to keep them.',
      action
    });
  const removeDrawings = () => history.reset((all) => ({ ...all, drawings: new Map() }));

  /** The light of the video or ringtone itself, unless it was made for another phone. */
  const hasOwnLight = media?.frames !== undefined && media.matrix === matrix;
  const progress = openProgress ?? drawProgress;
  const isReady = media !== null && progress === null;

  return {
    ...{ phone, matrix, media, files, history, show, frames, playback, source, toneMap, levelsAt },
    ...{
      hasSong,
      canPlay,
      hasOwnLight,
      progress,
      isReady,
      filename,
      setFilename,
      exportState,
      canRemoveDrawings
    },
    effect: findEffect(show.effectId),
    closeExport: () => setExportState('idle'),

    pickFile: async (file: File) => {
      // Drawings made to the demo are kept: they were the start of something.
      if (hasSong) {
        if (!(await canRemoveDrawings('Replace the song?', 'Replace'))) return;
        removeDrawings();
      }
      files.pick(file);
    },
    close: async () => {
      if (!(await canRemoveDrawings('Close the song?', 'Close'))) return;
      removeDrawings();
      files.close();
    },
    /** Asks first. Returns whether the phone can change. */
    preparePhone: async (next: MatrixDeviceId) => {
      if (next === phone) return false;
      const name = getDevice(next).name;
      if (!(await canRemoveDrawings(`Switch to ${name}?`, 'Remove and switch'))) return false;
      history.reset((all) => ({
        ...all,
        drawings: new Map(),
        // The light of a ringtone only fits its own phone, while a video is read again.
        effectId: media?.kind === 'audio' ? (all.effectId ?? FIRST_EFFECT) : all.effectId
      }));
      files.changeMatrix(MATRICES[next]);
      return true;
    },

    getCsv: () => levelsToCsv(levelsAt, frames.length),
    save: async () => {
      if (!hasSong || !isReady || exportState === 'saving') return;
      if (!show.effectId && !hasOwnLight && drawings.size === 0) {
        showError('There is no light yet', 'Pick an effect or draw some frames first.');
        return;
      }
      setExportState('saving');
      try {
        // Lets the dialog appear before the work begins.
        await new Promise((resolve) => setTimeout(resolve, 50));
        const csv = levelsToCsv(levelsAt, frames.length);
        await exportLight(media.audioFile, csv, phone, filename);
        setExportState('done');
      } catch (error) {
        console.error('Could not save:', error);
        const reason = error instanceof Error ? error.message : 'Please try again.';
        showError('Could not save', reason, 4000);
        setExportState('idle');
      }
    }
  };
}

export type MatrixEditor = ReturnType<typeof useMatrixEditor>;
