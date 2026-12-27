import { type RefObject, useEffect, useState } from 'react';
import { useAppStore } from '@/store';

/** The range moves in steps of this many pixels, so that scrolling rarely re-renders. */
const kStep = 600;

/** The part of the song on screen in milliseconds, with some extra on both sides. */
export function useVisibleRange(scrollRef: RefObject<HTMLElement | null>): [number, number] {
  const zoom = useAppStore((state) => state.zoom);
  const [[from, to], setPixels] = useState([0, 0]);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const update = () => {
      const first = Math.floor(element.scrollLeft / kStep) - 1;
      const last = Math.ceil((element.scrollLeft + element.clientWidth) / kStep) + 1;
      setPixels((old) =>
        old[0] === first * kStep && old[1] === last * kStep ? old : [first * kStep, last * kStep]
      );
    };
    update();
    element.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener('scroll', update);
      observer.disconnect();
    };
  }, [scrollRef]);

  return [(from / zoom) * 1000, (to / zoom) * 1000];
}
