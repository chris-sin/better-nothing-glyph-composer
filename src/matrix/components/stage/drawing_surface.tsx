import { useDrag } from '@use-gesture/react';
import { type MouseEvent, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import type { DrawTools } from '../../hooks/use_draw_tools';
import type { MatrixEditor } from '../../hooks/use_matrix_editor';
import { applyBrush, footprint, isFreehand, type Point } from '../../lib/brush';
import { blankDrawing, CLEAR, type Drawing, type Span } from '../../lib/drawings';
import { paintMatrix } from '../../lib/paint_matrix';
import { MatrixCanvas } from './matrix_canvas';

type Stroke = {
  /** What there was when the drag began, and where that was. */
  original: Drawing;
  origin: Point;
  drawing: Drawing;
  last: Point;
  span: Span;
};

/** Unlike anything the phone can show, so that nobody takes it for their drawing. */
const PREVIOUS_COLOR = [215, 25, 33] as const;
const WHITE = [255, 255, 255] as const;

type Props = { editor: MatrixEditor; tools: DrawTools };

/** Lies over the matrix while drawing: takes the strokes and shows what helps to place them. */
export function DrawingSurface({ editor, tools }: Props) {
  const { matrix, show, history, playback } = editor;
  const { size } = matrix;
  const { brush, cell, spanOf, showsPrevious } = tools;
  const previousRef = useRef<HTMLCanvasElement>(null);
  const hoverRef = useRef<HTMLCanvasElement>(null);
  const previous = cell > 0 ? show.drawings.get(spanOf(cell - 1).from) : undefined;
  const current = show.drawings.get(spanOf(cell).from);

  useEffect(() => {
    if (!previousRef.current) return;
    // Pixels that are drawn again now need no hint.
    const levels = showsPrevious && previous ? previous : [];
    const left = Array.from(levels, (level, i) => ((current?.[i] ?? CLEAR) === CLEAR ? level : 0));
    paintMatrix(previousRef.current, left, matrix, PREVIOUS_COLOR);
  }, [previous, current, showsPrevious, matrix]);

  const pointAt = (element: Element, x: number, y: number): Point => {
    const box = element.getBoundingClientRect();
    return [
      Math.floor(((x - box.left) / box.width) * size),
      Math.floor(((y - box.top) / box.height) * size)
    ];
  };
  const preview = (indexes: number[]) => {
    if (!hoverRef.current) return;
    const levels = new Array<number>(size * size).fill(0);
    for (const index of indexes) levels[index] = 255;
    paintMatrix(hoverRef.current, levels, matrix, WHITE);
  };
  const onMouseMove = ({ currentTarget, clientX, clientY, buttons }: MouseEvent) =>
    preview(buttons ? [] : footprint(brush, pointAt(currentTarget, clientX, clientY), matrix));

  const bind = useDrag(
    ({ xy: [x, y], buttons, first, last, memo, currentTarget }) => {
      const point = pointAt(currentTarget as Element, x, y);
      if (first) {
        preview([]);
        playback.pause();
        history.startGesture();
      }
      const start = (): Stroke => {
        const span = tools.getSpan();
        const original = show.drawings.get(span.from) ?? blankDrawing(matrix);
        return { original, origin: point, drawing: original, last: point, span };
      };
      const stroke: Stroke = first ? start() : memo;
      const used = buttons === 2 ? { ...brush, tool: 'eraser' as const } : brush;
      const hasMoved = first || point.join() !== stroke.last.join();
      const [base, from] = isFreehand(used.tool)
        ? [stroke.drawing, stroke.last]
        : [stroke.original, stroke.origin];
      const drawing = hasMoved ? applyBrush(base, used, from, point, matrix) : stroke.drawing;
      // Only pressing the mouse with the move tool changes nothing.
      if (hasMoved && !(first && used.tool === 'move')) tools.draw(drawing, stroke.span);
      if (last) history.endGesture();
      return { ...stroke, drawing, last: point };
    },
    { pointer: { buttons: [1, 2], keys: false } }
  );

  const layer = 'pointer-events-none absolute inset-0';
  const guide = `${layer} m-auto border-dashed border-foreground/50`;
  return (
    <div
      {...bind()}
      data-testid="drawing-surface"
      onContextMenu={(e) => e.preventDefault()}
      onMouseMove={onMouseMove}
      onMouseLeave={() => preview([])}
      className={cn(
        'absolute inset-0 touch-none rounded-full',
        brush.tool === 'move' ? 'cursor-move' : 'cursor-crosshair'
      )}
    >
      <MatrixCanvas
        key={`previous ${size}`}
        ref={previousRef}
        matrix={matrix}
        className={cn(layer, 'opacity-70')}
      />
      <MatrixCanvas
        key={`hover ${size}`}
        ref={hoverRef}
        matrix={matrix}
        className={cn(layer, 'opacity-50')}
      />
      {brush.mirrorsColumns && (
        <div data-testid="mirror-line" className={cn(guide, 'w-0 border-l')} />
      )}
      {brush.mirrorsRows && <div data-testid="mirror-line" className={cn(guide, 'h-0 border-t')} />}
    </div>
  );
}
