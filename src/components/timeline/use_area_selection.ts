import { type RefObject, useEffect, useState } from 'react';
import { getSelected } from '@/lib/blocks';
import { getRowBlocks } from '@/lib/rows';
import { useAppStore } from '@/store';
import { getCurrentRows } from '@/store/rows';

/** Smaller movements of the mouse are a click. */
const kMinDrag = 4;

type Point = { x: number; y: number };

const rectBetween = (a: Point, b: Point) =>
  new DOMRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(a.x - b.x), Math.abs(a.y - b.y));

/** Ids of the blocks inside a box, given in pixels from the top left of the rows. */
function findBlocks(box: DOMRect): string[] {
  const { items, zoom, settings } = useAppStore.getState();
  const [from, to] = [box.left, box.right].map((x) => (x / zoom) * 1000);
  const [first, last] = [box.top, box.bottom].map((y) =>
    Math.floor(y / settings.timelineRowHeight)
  );
  return getCurrentRows()
    .slice(Math.max(0, first), last + 1)
    .flatMap((row) => getRowBlocks(items, row))
    .filter(({ start, end }) => start <= to && end >= from)
    .flatMap(({ members }) => members.map((block) => block.id));
}

/**
 * Mouse actions on empty timeline space: a click clears the selection, a drag selects everything
 * in a box. Neither moves the playhead: only the waveform does. Returns the box while dragging.
 */
export function useAreaSelection(rowsRef: RefObject<HTMLElement | null>) {
  const [box, setBox] = useState<DOMRect | null>(null);

  useEffect(() => {
    const rows = rowsRef.current;
    if (!rows) return;
    let start: Point;
    let kept: string[] = [];
    let isDrag = false;

    // Measured from the rows, so that scrolling in between doesn't matter.
    const locate = (e: MouseEvent): Point => {
      const { left, top } = rows.getBoundingClientRect();
      return { x: e.clientX - left, y: e.clientY - top };
    };

    const onMove = (e: MouseEvent) => {
      const point = locate(e);
      isDrag ||= Math.hypot(point.x - start.x, point.y - start.y) >= kMinDrag;
      if (!isDrag) return;
      const area = rectBetween(start, point);
      setBox(area);
      useAppStore.getState().selectIds(new Set([...kept, ...findBlocks(area)]));
    };

    const stop = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      setBox(null);
    };

    const onUp = () => {
      stop();
      if (isDrag) return;
      if (kept.length === 0) useAppStore.getState().selectAll(false);
    };

    const onDown = (e: MouseEvent) => {
      if (e.button !== 0 || (e.target as Element).closest('[data-block-id]')) return;
      e.preventDefault(); // Keeps the browser from selecting text.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      const isAdditive = e.shiftKey || e.ctrlKey || e.metaKey;
      const selected = getSelected(useAppStore.getState().items);
      kept = isAdditive ? selected.map((block) => block.id) : [];
      start = locate(e);
      isDrag = false;
      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    };

    rows.addEventListener('mousedown', onDown);
    return () => {
      rows.removeEventListener('mousedown', onDown);
      stop();
    };
  }, [rowsRef]);

  return box;
}
