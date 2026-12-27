import { memo, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { FPS, type Matrix } from '../../lib/matrix';
import { paintMatrix } from '../../lib/paint_matrix';
import { MatrixCanvas } from '../stage/matrix_canvas';

interface Props {
  index: number;
  /** In CSS pixels. */
  width: number;
  /** First frame of the cell. */
  frame: number;
  levelsAt: (frame: number) => number[];
  matrix: Matrix;
  isCurrent: boolean;
  isSelected: boolean;
  isDrawn: boolean;
}

/** A small picture of a frame. The filmstrip that contains it handles the click. */
export const FrameCell = memo(function FrameCell(props: Props) {
  const { index, width, frame, levelsAt, matrix, isCurrent, isSelected, isDrawn } = props;
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) paintMatrix(ref.current, levelsAt(frame), matrix);
  }, [frame, levelsAt, matrix]);

  return (
    <button
      type="button"
      tabIndex={-1}
      data-cell={index}
      aria-label={`Drawing ${index + 1}${isDrawn ? ', drawn' : ''}`}
      aria-current={isCurrent}
      aria-pressed={isSelected}
      className="absolute top-0 flex flex-col items-center gap-1.5 px-1 outline-none"
      style={{ left: index * width, width }}
    >
      <span
        className={cn(
          'w-full rounded-xl border bg-black p-1.5',
          isSelected && 'border-foreground bg-accent',
          isCurrent && 'border-signal'
        )}
      >
        <MatrixCanvas key={matrix.size} ref={ref} matrix={matrix} className="block" />
      </span>
      <span className="flex items-center gap-1.5 font-mono text-[10px] tabular-nums text-muted-foreground">
        {isDrawn && <span className="size-1.5 rounded-full bg-foreground" />}
        {(frame / FPS).toFixed(2)}
      </span>
    </button>
  );
});
