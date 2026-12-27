import { useRef } from 'react';
import { useFrame } from '@/hooks/use_frame';
import type { MatrixEditor } from '../../hooks/use_matrix_editor';
import { dimEffect } from '../../lib/drawings';
import { paintMatrix } from '../../lib/paint_matrix';
import { MatrixCanvas } from './matrix_canvas';

type Props = {
  editor: MatrixEditor;
  /** While drawing, the effect is faint until the song plays. */
  isDrawing?: boolean;
  className?: string;
};

/** The light at the playback position, painted without rendering. */
export function LiveMatrix({ editor, isDrawing = false, className }: Props) {
  const { levelsAt, playback, matrix, frames, show } = editor;
  const isDimmed = isDrawing && !playback.isPlaying;
  const ref = useRef<HTMLCanvasElement>(null);
  const shown = useRef<{ levelsAt?: typeof levelsAt; index: number; isDimmed?: boolean }>({
    index: -1
  });

  useFrame(() => {
    const index = playback.getFrame();
    const last = shown.current;
    const isShown =
      last.levelsAt === levelsAt && last.index === index && last.isDimmed === isDimmed;
    if (!ref.current || !frames[index] || isShown) return;
    const levels = levelsAt(index);
    const drawing = show.drawings.get(index);
    paintMatrix(ref.current, isDimmed ? dimEffect(levels, drawing) : levels, matrix);
    shown.current = { levelsAt, index, isDimmed };
    ref.current.dataset.frame = String(index);
  });

  // Changing the size of a canvas clears it, so another phone needs another canvas.
  return <MatrixCanvas key={matrix.size} ref={ref} matrix={matrix} className={className} />;
}
