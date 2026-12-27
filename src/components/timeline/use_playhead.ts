import { type RefObject, useEffect, useRef } from 'react';
import { session } from '@/lib/session';
import { useAppStore } from '@/store';

/** How long the timeline stays put after someone worked in it, in milliseconds. */
const kRestTime = 3000;

/**
 * Keeps the playhead line in place, and turns the page when playback leaves the visible part.
 * It doesn't while someone is busy with the rows, which must not move away under their hands.
 */
export function usePlayhead(
  scrollRef: RefObject<HTMLElement | null>,
  playheadRef: RefObject<HTMLElement | null>
) {
  const lastX = useRef(0);
  const isPressed = useRef(false);
  const workedAt = useRef(-Infinity);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const onDown = (e: PointerEvent) => {
      isPressed.current = (e.target as Element).closest('[data-rows]') !== null;
    };
    const onUp = () => {
      if (isPressed.current) workedAt.current = performance.now();
      isPressed.current = false;
    };
    element.addEventListener('pointerdown', onDown, true);
    window.addEventListener('pointerup', onUp, true);
    window.addEventListener('pointercancel', onUp, true);
    return () => {
      element.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('pointerup', onUp, true);
      window.removeEventListener('pointercancel', onUp, true);
    };
  }, [scrollRef]);

  return () => {
    const x = (session.audioPosition / 1000) * useAppStore.getState().zoom;
    if (playheadRef.current) playheadRef.current.style.marginLeft = `${x}px`;

    const { scrollLeft = 0, clientWidth = 0 } = scrollRef.current ?? {};
    const right = scrollLeft + clientWidth * 0.95;
    const isBusy = isPressed.current || performance.now() - workedAt.current < kRestTime;
    // Only at the edge itself, so that nothing jumps if the user scrolled away.
    if (useAppStore.getState().isPlaying && !isBusy && lastX.current <= right && x > right) {
      scrollRef.current?.scrollTo({ left: x - clientWidth * 0.1, behavior: 'smooth' });
    }
    lastX.current = x;
  };
}
