import { useDrag } from '@use-gesture/react';
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import type { DrawTools } from '../../hooks/use_draw_tools';
import type { MatrixEditor } from '../../hooks/use_matrix_editor';
import { applyBrush } from '../../lib/brush';
import { blankDrawing, type Drawing, type Span } from '../../lib/drawings';
import { paintMatrix } from '../../lib/paint_matrix';
import { MatrixCanvas } from './matrix_canvas';

type Point = readonly [col: number, row: number];
type Stroke = { drawing: Drawing; from: Point; span: Span };

type Props = { editor: MatrixEditor; tools: DrawTools };

/** Lies over the matrix while drawing: takes the strokes and shows the previous drawing faintly. */
export function DrawingSurface({ editor, tools }: Props) {
  const { matrix, show, history, playback } = editor;
  const { brush, cell, spanOf, showsPrevious } = tools;
  const ghostRef = useRef<HTMLCanvasElement>(null);
  const previous = showsPrevious && cell > 0 ? show.drawings.get(spanOf(cell - 1).from) : undefined;

  useEffect(() => {
    if (ghostRef.current) paintMatrix(ghostRef.current, previous ?? [], matrix, true);
  }, [previous, matrix]);

  const bind = useDrag(
    ({ xy: [x, y], buttons, first, last, memo, currentTarget }) => {
      const box = (currentTarget as Element).getBoundingClientRect();
      const point: Point = [
        Math.floor(((x - box.left) / box.width) * matrix.size),
        Math.floor(((y - box.top) / box.height) * matrix.size)
      ];
      if (first) {
        playback.pause();
        history.startGesture();
      }
      const span = first ? tools.getSpan() : (memo as Stroke).span;
      const stroke: Stroke = first
        ? { drawing: show.drawings.get(span.from) ?? blankDrawing(matrix), from: point, span }
        : memo;
      const hasMoved = first || point.join() !== stroke.from.join();
      const isErasing = buttons === 2;
      const drawing = hasMoved
        ? applyBrush(
            stroke.drawing,
            isErasing ? { ...brush, tool: 'eraser' } : brush,
            stroke.from,
            point,
            matrix
          )
        : stroke.drawing;
      if (hasMoved) tools.draw(drawing, span);
      if (last) history.endGesture();
      return { drawing, from: point, span };
    },
    { pointer: { buttons: [1, 2], keys: false } }
  );

  return (
    <div
      {...bind()}
      data-testid="drawing-surface"
      title="Draw here. The right mouse button erases."
      onContextMenu={(e) => e.preventDefault()}
      className={cn('absolute inset-0 cursor-crosshair touch-none rounded-full')}
    >
      <MatrixCanvas
        key={matrix.size}
        ref={ghostRef}
        matrix={matrix}
        className="pointer-events-none opacity-25"
      />
    </div>
  );
}
