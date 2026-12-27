import { useEffect } from 'react';
import type WaveSurfer from 'wavesurfer.js';
import { useTour, useTourStep } from './use_tour';

/** Plays the demo over and over, without sound, during the steps where something should move. */
export function useDemoPlayback(player: WaveSurfer | null) {
  const isDemo = useTour((state) => state.demo !== null);
  const isPlaying = useTourStep()?.isPlaying ?? false;

  useEffect(() => {
    const isCalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!player || !isDemo || !isPlaying || isCalm) return;
    // Without the demo there would be nothing moving, but the tour works all the same.
    const play = () => void player.play().catch(() => {});
    player.setMuted(true);
    const stop = player.on('finish', () => {
      player.setTime(0);
      play();
    });
    play();
    return () => {
      stop();
      player.pause();
    };
  }, [player, isDemo, isPlaying]);
}
