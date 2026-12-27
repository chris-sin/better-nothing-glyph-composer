import { useState } from 'react';
import type { Brush } from '../lib/brush';
import { copySpan, type Drawing, pasteAt, setDrawing, type Span } from '../lib/drawings';
import { FPS } from '../lib/matrix';
import type { MatrixEditor } from './use_matrix_editor';
import { useCurrentCell } from './use_playback';

/** Frames that one drawing lasts. */
export const HOLDS = [1, 2, 4, 6, 12] as const;
export const describeHold = (hold: number) => `${FPS / hold} fps`;

/** The brush, and the group of frames ("cell") that is being drawn on. */
export function useDrawTools({ history, show, playback, levelsAt, matrix }: MatrixEditor) {
  const [brush, setBrush] = useState<Brush>({
    tool: 'pen',
    level: 255,
    size: 1,
    isMirrored: false
  });
  const [hold, setHold] = useState<number>(6);
  const [showsPrevious, setShowsPrevious] = useState(true);
  const [selection, setSelection] = useState<Span | null>(null);
  const [clipboard, setClipboard] = useState<(Drawing | undefined)[]>([]);
  const cell = useCurrentCell(playback, hold);
  const { frameCount, seek, pause, getFrame } = playback;

  const spanOf = (index: number): Span => ({
    from: index * hold,
    to: Math.min((index + 1) * hold, frameCount)
  });
  /** `cell` is only known after a render, too late for anything done right after going to a frame. */
  const getCell = () => Math.floor(getFrame() / hold);
  /** What the buttons and keys act on. */
  const getTarget = () => selection ?? spanOf(getCell());
  const { drawings } = show;
  const change = (next: typeof drawings, name: string) => history.commit({ drawings: next }, name);
  const goTo = (index: number) => {
    pause();
    setSelection(null);
    seek(Math.max(0, Math.min(index, Math.ceil(frameCount / hold) - 1)) * hold);
  };
  const copy = () => setClipboard(copySpan(drawings, getTarget()));
  const remove = (name = 'Delete drawing') => change(setDrawing(drawings, getTarget()), name);

  return {
    ...{ brush, hold, cell, selection, showsPrevious, setShowsPrevious },
    cellCount: Math.ceil(frameCount / hold),
    spanOf,
    goTo,
    step: (by: number) => goTo(getCell() + by),
    getSpan: () => spanOf(getCell()),
    updateBrush: (changes: Partial<Brush>) => setBrush({ ...brush, ...changes }),
    setHold: (next: number) => {
      setSelection(null);
      setHold(next);
    },
    /** Selects everything from the current cell to this one. */
    selectTo: (index: number) => {
      const current = getCell();
      const [first, last] = [Math.min(current, index), Math.max(current, index)];
      setSelection({ from: spanOf(first).from, to: spanOf(last).to });
    },
    selectNone: () => setSelection(null),
    draw: (drawing: Drawing, span: Span) =>
      history.commit(
        (all) => ({ drawings: setDrawing(all.drawings, span, drawing) }),
        brush.tool === 'eraser' ? 'Erase' : 'Draw'
      ),
    hasDrawing: copySpan(drawings, selection ?? spanOf(cell)).some(Boolean),
    canPaste: clipboard.length > 0,
    copy,
    cut: () => {
      copy();
      remove('Cut drawing');
    },
    paste: () =>
      change(pasteAt(drawings, clipboard, getTarget().from, frameCount), 'Paste drawing'),
    remove,
    /** Copies the frames to the ones right after them and goes there. */
    repeat: () => {
      const { from, to } = getTarget();
      change(pasteAt(drawings, copySpan(drawings, { from, to }), to, frameCount), 'Repeat drawing');
      pause();
      seek(to);
      setSelection(selection && { from: to, to: Math.min(to + to - from, frameCount) });
    },
    /** Turns what the phone shows into a drawing, to change it by hand. */
    trace: () => {
      const target = getTarget();
      change(
        setDrawing(
          drawings,
          target,
          Int16Array.from(levelsAt(target.from), (level, i) =>
            matrix.pixels[i].visible && level > 0 ? Math.round(level) : -1
          )
        ),
        'Trace the effect'
      );
    }
  };
}

export type DrawTools = ReturnType<typeof useDrawTools>;
