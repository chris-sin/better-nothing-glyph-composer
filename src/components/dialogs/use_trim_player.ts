import { useEffect, useRef, useState } from 'react';
import { useFrame } from '@/hooks/use_frame';
import type { Range } from '@/lib/trim';

/**
 * Plays the song in the trim dialog. Playback ends, or starts over, where the chosen part ends.
 * Beyond it the song plays on, to look for a better part.
 */
export function useTrimPlayer(file: File, { start, end }: Range, isLooping: boolean) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const lastTime = useRef(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    audioRef.current!.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const getTime = () => audioRef.current?.currentTime ?? 0;

  const seek = (time: number) => {
    audioRef.current!.currentTime = time;
    lastTime.current = time;
  };

  const toggle = () => {
    const audio = audioRef.current!;
    if (audio.paused) void audio.play();
    else audio.pause();
  };

  /** Back to where the part begins. */
  const stop = () => {
    audioRef.current!.pause();
    seek(start);
  };

  const finish = () => {
    stop();
    if (isLooping) void audioRef.current!.play();
  };

  useFrame(() => {
    const time = getTime();
    const hasPassedEnd = lastTime.current < end && time >= end;
    lastTime.current = time;
    if (isPlaying && hasPassedEnd) finish();
  });

  const audioProps = {
    ref: audioRef,
    onPlay: () => setIsPlaying(true),
    onPause: () => setIsPlaying(false),
    onEnded: finish
  };

  return { audioProps, isPlaying, getTime, seek, toggle, stop };
}
