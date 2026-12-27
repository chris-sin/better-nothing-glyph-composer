import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { FPS } from '../lib/matrix';

const REFRESH_MS = 1000 / 30;

/** Aims at the middle of a frame, so that rounding never lands on the one before it. */
const timeOfFrame = (frame: number) => (frame + 0.5) / FPS;

/** Plays the sound and tells which frame belongs to the current moment. */
export function usePlayback(audioFile: File | undefined, frameCount: number) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeedState] = useState(1);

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
    listen('ended', () => {
      setIsPlaying(false);
      setFrameIndex(0);
    });
    listen('error', () => toast.error('Failed to load audio file'));

    return () => {
      events.abort();
      element.pause();
      URL.revokeObjectURL(url);
      audio.current = null;
      setIsPlaying(false);
      setFrameIndex(0);
    };
  }, [audioFile]);

  /** The frame that belongs to the sound right now, which `frameIndex` follows a little later. */
  const currentFrame = useCallback(
    () => Math.min(Math.floor((audio.current?.currentTime ?? 0) * FPS), frameCount - 1),
    [frameCount]
  );

  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => setFrameIndex(currentFrame()), REFRESH_MS);
    return () => clearInterval(timer);
  }, [isPlaying, currentFrame]);

  const goToFrame = (target: number) => {
    if (!audio.current) return;
    const next = Math.max(0, Math.min(frameCount - 1, target));
    audio.current.currentTime = next === 0 ? 0 : timeOfFrame(next);
    setFrameIndex(next);
  };

  const play = async () => {
    if (!audio.current) return;
    try {
      audio.current.playbackRate = speed;
      await audio.current.play();
    } catch (error) {
      // Pausing or closing before the sound has started also ends up here.
      if (error instanceof Error && error.name === 'AbortError') return;
      console.error('Could not start playback:', error);
      toast.error('Failed to start playback. Please try again.');
    }
  };

  const pause = () => audio.current?.pause();

  return {
    frameIndex,
    currentFrame,
    frameCount,
    /** Position from 0 to 100. */
    progress: frameCount > 0 ? (frameIndex / frameCount) * 100 : 0,
    isPlaying,
    speed,
    toggle: () => (isPlaying ? pause() : void play()),
    stop: () => {
      pause();
      goToFrame(0);
    },
    playFrom: (frame: number) => {
      goToFrame(frame);
      void play();
    },
    step: (frames: number) => goToFrame(frameIndex + frames),
    seek: (progress: number) => goToFrame(Math.round((progress / 100) * frameCount)),
    setSpeed: (next: number) => {
      setSpeedState(next);
      if (audio.current) audio.current.playbackRate = next;
    }
  };
}

export type Playback = ReturnType<typeof usePlayback>;
