import { type MouseEvent, useEffect, useRef, useState } from 'react';
import { clamp } from '@/lib/math';
import type { DrawTools } from '../../hooks/use_draw_tools';
import type { MatrixEditor } from '../../hooks/use_matrix_editor';
import { FrameCell } from './frame_cell';

const [MIN_WIDTH, MAX_WIDTH] = [92, 136];
/** Height of the time below a cell, and the scroll bar. */
const BELOW = 40;
/** Cells drawn on each side of the ones on screen. */
const MARGIN = 3;

/** Every frame of the song beside each other. Only those on screen exist. */
export function Filmstrip({ editor, tools }: { editor: MatrixEditor; tools: DrawTools }) {
  const { levelsAt, matrix, show, playback } = editor;
  const { cell, cellCount, spanOf, selection, goTo, selectTo } = tools;
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ first: 0, count: 20, width: MIN_WIDTH });

  const { width } = view;

  const measure = () => {
    const { scrollLeft, clientWidth, clientHeight } = ref.current!;
    const width = clamp(clientHeight - BELOW, MIN_WIDTH, MAX_WIDTH);
    const first = Math.max(0, Math.floor(scrollLeft / width) - MARGIN);
    const count = Math.ceil(clientWidth / width) + 2 * MARGIN;
    setView((old) =>
      old.first === first && old.count === count && old.width === width
        ? old
        : { first, count, width }
    );
  };

  useEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);

  // Keeps the current cell in view: while playing in the middle, else only if it would be hidden.
  useEffect(() => {
    const strip = ref.current!;
    const left = cell * width;
    const isHidden = left < strip.scrollLeft || left + width > strip.scrollLeft + strip.clientWidth;
    if (playback.isPlaying || isHidden) {
      strip.scrollLeft = left - (strip.clientWidth - width) / 2;
    }
  }, [cell, playback.isPlaying, cellCount, width]);

  const onClick = (e: MouseEvent) => {
    const index = (e.target as Element).closest<HTMLElement>('[data-cell]')?.dataset.cell;
    if (index === undefined) return;
    if (e.shiftKey) selectTo(Number(index));
    else goTo(Number(index));
  };

  const last = Math.min(cellCount, view.first + view.count);
  return (
    <div
      ref={ref}
      role="group"
      aria-label="Frames"
      onScroll={measure}
      onClick={onClick}
      className="min-h-32 flex-1 overflow-x-auto overflow-y-hidden px-3 sm:px-6"
    >
      <div className="relative h-full" style={{ width: cellCount * width }}>
        {Array.from({ length: Math.max(0, last - view.first) }, (_, i) => {
          const index = view.first + i;
          const { from } = spanOf(index);
          return (
            <FrameCell
              key={index}
              {...{ index, width, levelsAt, matrix }}
              frame={from}
              isCurrent={index === cell}
              isSelected={selection !== null && from >= selection.from && from < selection.to}
              isDrawn={show.drawings.has(from)}
            />
          );
        })}
      </div>
    </div>
  );
}
