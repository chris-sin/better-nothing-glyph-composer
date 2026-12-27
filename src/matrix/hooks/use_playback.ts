import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@/hooks/use_frame';
import { clamp } from '@/lib/math';
import { showError } from '@/lib/notify';
import { FPS } from '../lib/matrix';

/** Aims at the middle of a frame, so that rounding never lands on the one before it. */
const timeOfFrame = (frame: number) => (frame === 0 ? 0 : (frame + 0.5) / FPS);

/** Plays the sound. `getFrame` tells which frame belongs to it right now, without rendering. */
export function usePlayback(audioFile: File | undefined, frameCount: number) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [isLooping, setIsLooping] = useState(false);

  useEffect(() => {
    if (!audioFile) return;
    const url = URL.createObjectURL(audioFile);
    const element = new Audio(url);
    audio.current = element;
    const events = new AbortController();
    const listen = (event: string, listener: () => void) =>
      element.addEventListener(event, listener, { signal: events.signal });
    listen('play', () => setIsPlaying(true));
    listen('pause', () => setIsPlaying(false));
    listen('ended', () => (element.currentTime = 0));
    listen('error', () => showError('Could not play this song', 'Please try another file.'));
    return () => {
      events.abort();
      element.pause();
      URL.revokeObjectURL(url);
      audio.current = null;
      setIsPlaying(false);
    };
  }, [audioFile]);

  useEffect(() => {
    if (!audio.current) return;
    // Loading a file resets the speed to the default one.
    audio.current.defaultPlaybackRate = audio.current.playbackRate = speed;
    audio.current.loop = isLooping;
  }, [audioFile, speed, isLooping]);

  const getFrame = useCallback(
    () =>
      clamp(Math.floor((audio.current?.currentTime ?? 0) * FPS), 0, Math.max(0, frameCount - 1)),
    [frameCount]
  );
  const seek = useCallback(
    (frame: number) => {
      if (!audio.current) return;
      audio.current.currentTime = timeOfFrame(clamp(Math.round(frame), 0, frameCount - 1));
    },
    [frameCount]
  );
  const play = useCallback(async () => {
    try {
      await audio.current?.play();
    } catch (error) {
      // Pausing or closing before the sound has started also ends up here.
      if (error instanceof Error && error.name === 'AbortError') return;
      console.error('Could not start playback:', error);
      showError('Could not play this song', 'Please try again.');
    }
  }, []);
  const pause = useCallback(() => audio.current?.pause(), []);

  return useMemo(
    () => ({
      ...{ isPlaying, speed, isLooping, frameCount },
      ...{ getFrame, seek, pause, setSpeed, setIsLooping },
      toggle: () => (isPlaying ? pause() : void play()),
      playFrom: (frame: number) => {
        seek(frame);
        void play();
      }
    }),
    [isPlaying, speed, isLooping, frameCount, getFrame, seek, play, pause]
  );
}

export type Playback = ReturnType<typeof usePlayback>;

/** The number of the current group of `size` frames. Renders only when that changes. */
export function useCurrentCell({ getFrame }: Playback, size: number): number {
  const [cell, setCell] = useState(0);
  useFrame(() => setCell(Math.floor(getFrame() / size)));
  return cell;
}
