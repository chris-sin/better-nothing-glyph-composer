import { useEffect } from 'react';
import type WaveSurfer from 'wavesurfer.js';
import { isTyping } from '@/lib/keyboard';
import { useAppStore } from '@/store';

/** The space bar plays and pauses. */
export function usePlaybackKey(player: WaveSurfer | null) {
  const isEnabled = useAppStore((state) => state.settings.isKeyboardGestureEnabled);

  useEffect(() => {
    if (!player || !isEnabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || isTyping(e.target)) return;
      e.preventDefault();
      player.playPause();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [player, isEnabled]);
}
