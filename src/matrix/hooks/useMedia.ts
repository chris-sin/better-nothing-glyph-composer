import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { drawAllFrames, EFFECTS } from '../effects';
import { defaultParams, type Effect } from '../effects/effect';
import { COMMON_PARAMS, type EffectParams } from '../effects/params';
import { analyseAudio, decodeAudio } from '../lib/audio_analysis';
import { loadContent } from '../lib/cover_file';
import type { CropCircle } from '../lib/crop';
import { createFrame } from '../lib/matrix';
import { type Media, wait } from '../lib/media';
import { processVideo } from '../lib/process_video';
import type { useJob } from './useJob';

/** Waits for the slider to rest before drawing everything again. */
const REDRAW_DELAY_MS = 300;

/** Everything the frames of an audio file depend on besides the sound. */
interface Drawing {
  effect: Effect | null;
  params: EffectParams | null;
  /** Shared by all effects that show text. */
  text: string;
  /** The picture for effects that show one: an image, or a song with a cover. */
  coverFile: File | null;
}

interface Options {
  run: ReturnType<typeof useJob>['run'];
  cancel: () => void;
  onLoaded: (media: Media, sourceFile: File) => void;
}

/** The opened audio or video file and, for audio, the effect that draws its frames. */
export function useMedia({ run, cancel, onLoaded }: Options) {
  const [media, setMedia] = useState<Media | null>(null);
  const [videoToCrop, setVideoToCrop] = useState<File | null>(null);
  const [effect, setEffect] = useState<Effect | null>(null);
  const [paramsByEffect, setParamsByEffect] = useState<Record<string, EffectParams>>({});
  /** Kept when another effect is picked. */
  const [commonParams, setCommonParams] = useState<EffectParams>({});
  const [text, setText] = useState('GLYPH');
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const paramsOf = useCallback(
    (other: Effect): EffectParams => ({
      ...defaultParams(other),
      ...paramsByEffect[other.id],
      ...commonParams
    }),
    [paramsByEffect, commonParams]
  );
  const params = effect && paramsOf(effect);

  const openMedia = (opened: Media, sourceFile: File) => {
    setMedia(opened);
    onLoaded(opened, sourceFile);
    toast.success(`Ready! ${opened.frames.length} display frames created at 60Hz.`);
  };

  const openAudio = (file: File) =>
    run(
      async (job) => {
        const buffer = await decodeAudio(file);
        const analysis = await analyseAudio(buffer, job);
        if (analysis.length === 0) throw new Error('The audio is shorter than one frame');
        const frames = Array(analysis.length).fill(createFrame());
        const durationMs = buffer.duration * 1000;
        setCoverFile(file);
        openMedia({ kind: 'audio', audioFile: file, frames, durationMs, analysis }, file);
      },
      (error) => {
        console.error('Could not process the audio:', error);
        toast.error('Failed to process audio file. Please try again.');
      }
    );

  const openVideo = (file: File, crop: CropCircle) => {
    setVideoToCrop(null);
    toast.info('Processing video with crop settings... This may take a while.');
    return run(
      async (job) => openMedia(await processVideo(file, crop, job), file),
      (error) => {
        console.error('Could not process the video:', error);
        toast.error('Failed to process video. Please try again.');
      }
    );
  };

  const openFile = (file: File) => {
    if (file.type.startsWith('video/')) setVideoToCrop(file);
    else if (file.type.startsWith('audio/')) void openAudio(file);
    else toast.error('Please select a valid video or audio file');
  };

  const redraw = (changes: Partial<Drawing>, delayMs = 0) => {
    const next: Drawing = { effect, params, text, coverFile, ...changes };
    const { effect: nextEffect, params: nextParams } = next;
    if (!nextEffect || !nextParams || media?.kind !== 'audio') return;
    void run(
      async (job) => {
        await wait(delayMs, job.signal);
        const content = await loadContent(nextEffect, next.text, next.coverFile);
        const frames = await drawAllFrames(nextEffect, nextParams, content, media.analysis, job);
        setMedia((current) => current && { ...current, frames });
      },
      (error) => {
        console.error(`Could not draw ${nextEffect.name}:`, error);
        toast.error('Failed to apply preset. Please try again.');
      }
    );
  };

  const selectEffect = (effectId: string) => {
    const nextEffect = EFFECTS.find(({ id }) => id === effectId);
    if (!nextEffect) return;
    setEffect(nextEffect);
    redraw({ effect: nextEffect, params: paramsOf(nextEffect) });
  };

  const changeParams = (nextParams: EffectParams) => {
    if (!effect) return;
    setParamsByEffect((all) => ({ ...all, [effect.id]: nextParams }));
    setCommonParams(
      Object.fromEntries(Object.keys(COMMON_PARAMS).map((name) => [name, nextParams[name]]))
    );
    redraw({ params: nextParams }, REDRAW_DELAY_MS);
  };

  const changeText = (nextText: string) => {
    setText(nextText);
    redraw({ text: nextText }, REDRAW_DELAY_MS);
  };

  const chooseCover = (picture: File) => {
    setCoverFile(picture);
    redraw({ coverFile: picture });
  };

  const close = () => {
    cancel();
    setMedia(null);
    setEffect(null);
  };

  return {
    media,
    videoToCrop,
    effect,
    params,
    paramsOf,
    text,
    coverFile,
    openFile,
    openVideo,
    cancelCrop: () => setVideoToCrop(null),
    selectEffect,
    changeParams,
    changeText,
    chooseCover,
    close
  };
}
