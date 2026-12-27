import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { DeviceId } from '@/lib/devices';
import { getLongLights } from '@/lib/rows';
import { session } from '@/lib/session';
import { useAppStore } from '@/store';

/** Width of the row names, which cover the left side. Long lights need room for an arrow. */
export const getHeaderWidth = (id: DeviceId) => (getLongLights(id).length > 0 ? 58 : 40);
const kWheelSpeed = 0.005;

/**
 * Keeps the same moment in place while zooming: the one under the mouse when zooming with the
 * wheel, otherwise the playhead, or the middle if the playhead is out of view.
 */
export function useZoom(scrollRef: RefObject<HTMLElement | null>) {
  const zoom = useAppStore((state) => state.zoom);
  const headerWidth = useAppStore((state) => getHeaderWidth(state.phoneModel));
  const previous = useRef(zoom);
  const mouseX = useRef<number | null>(null);
  const audioDuration = useAppStore((state) => state.audioDuration);
  /** The zoom that shows the whole song, and the one to go back to. */
  const [fit, setFit] = useState({ zoom: 0, before: 0, audioDuration: 0 });
  // Zooming in any other way, or opening another song, leaves nothing to go back to.
  const isFit = fit.zoom === zoom && fit.audioDuration === audioDuration;

  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element || previous.current === zoom) return;
    const playheadX = (session.audioPosition / 1000) * previous.current - element.scrollLeft;
    const width = element.clientWidth - headerWidth;
    const isPlayheadVisible = playheadX >= 0 && playheadX <= width;
    const x = mouseX.current ?? (isPlayheadVisible ? playheadX : width / 2);
    const seconds = (element.scrollLeft + x) / previous.current;
    element.scrollLeft = seconds * zoom - x;
    previous.current = zoom;
    mouseX.current = null;
  }, [zoom, scrollRef, headerWidth]);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    // Pinching on a trackpad also arrives as a wheel event with the Ctrl key.
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      mouseX.current = e.clientX - element.getBoundingClientRect().left - headerWidth;
      const { zoom, setZoom } = useAppStore.getState();
      setZoom(zoom * Math.exp(-e.deltaY * kWheelSpeed));
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => element.removeEventListener('wheel', onWheel);
  }, [scrollRef, headerWidth]);

  /** Shows the whole song at once, or goes back to the zoom from before. */
  const toggleFit = () => {
    const { setZoom } = useAppStore.getState();
    if (isFit) return setZoom(fit.before);
    const width = (scrollRef.current?.clientWidth ?? 0) - headerWidth;
    if (audioDuration <= 0 || width <= 0) return;
    setZoom((width / audioDuration) * 1000);
    const next = useAppStore.getState().zoom;
    if (next !== zoom) setFit({ zoom: next, before: zoom, audioDuration });
  };
  return { isFit, toggleFit };
}
