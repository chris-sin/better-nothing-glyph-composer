import { useEffect, useState } from 'react';
import { makeDemoSong } from '@/lib/demo_song';
import { showError, showInfo } from '@/lib/notify';
import type { CropCircle } from '../lib/crop';
import type { Matrix } from '../lib/matrix';
import { type JobContext, type Media, readLight, readSound } from '../lib/media';
import { processVideo } from '../lib/process_video';
import { useJob } from './use_job';

/** The opened song or video. Until there is one, a short beat for the previews and the tour. */
export function useMedia(matrix: Matrix, onOpened: (media: Media) => void) {
  const [media, setMedia] = useState<Media | null>(null);
  const [demo, setDemo] = useState<Media | null>(null);
  const [picked, setPicked] = useState<File | null>(null);
  const { progress, run, cancel } = useJob();

  const open = (read: (job: JobContext) => Promise<Media>, isNew = true) => {
    setPicked(null);
    void run(
      async (job) => {
        const opened = await read(job);
        setMedia(opened);
        if (isNew) onOpened(opened);
      },
      (error) => {
        console.error('Could not open the file:', error);
        showError('Could not read this file', 'Please try another one.');
      }
    );
  };

  const readDemo = () =>
    void run(
      async (job) => {
        const { buffer, file } = makeDemoSong();
        const sound = await readSound(file, job, buffer);
        setDemo({ kind: 'audio', name: 'Demo', source: file, isDemo: true, ...sound });
      },
      (error) => console.warn('No demo in this browser:', error)
    );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(readDemo, []);

  /** Opens the part of a song that was chosen in the trim dialog. */
  const openSong = (source: File, trimmed: Blob, start: number) =>
    open(async (job) => {
      const audioFile = new File([trimmed], 'trimmed_audio.wav', { type: 'audio/wav' });
      const sound = await readSound(audioFile, job);
      const frames = await readLight(source, start, matrix).catch((error) => {
        console.warn('Could not read the light in this file:', error);
        return undefined;
      });
      if (frames) showInfo('Song loaded', 'Its light was loaded too.', 1500);
      return { kind: 'audio', name: source.name, source, frames, matrix, ...sound };
    });

  const readVideo = async (source: File, crop: CropCircle, target: Matrix, job: JobContext) => {
    const { frames, audioFile } = await processVideo(source, crop, target, job);
    const sound = await readSound(audioFile, job);
    const kind = 'video' as const;
    return { kind, name: source.name, source, crop, frames, matrix: target, ...sound };
  };

  return {
    media: media ?? demo,
    progress,
    picked,
    pick: (file: File) => {
      const isKnown =
        /^(audio|video)\//.test(file.type) || /\.(ogg|opus|flac|m4a)$/i.test(file.name);
      if (isKnown) setPicked(file);
      else showError('This is not a song or a video', 'Please choose another file.');
    },
    cancelPick: () => setPicked(null),
    openSong,
    openVideo: (source: File, crop: CropCircle) =>
      open((job) => readVideo(source, crop, matrix, job)),
    /** Reads a video again, because every matrix shows it in its own size. */
    changeMatrix: (next: Matrix) => {
      if (media?.kind !== 'video') return;
      open((job) => readVideo(media.source, media.crop!, next, job), false);
    },
    close: () => {
      cancel();
      setMedia(null);
    }
  };
}
