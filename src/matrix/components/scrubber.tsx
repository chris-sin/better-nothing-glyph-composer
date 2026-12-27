import { useDrag } from '@use-gesture/react';
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@/hooks/use_frame';
import { drawPeaks } from '@/lib/draw_peaks';
import { clamp } from '@/lib/math';
import type { MatrixEditor } from '../hooks/use_matrix_editor';
import { drawnSpans } from '../lib/drawings';
import { FPS } from '../lib/matrix';

/** The whole song, to move the playhead. White lines below it show where there are drawings. */
export function Scrubber({ editor }: { editor: MatrixEditor }) {
  const { media, canPlay, show, playback } = editor;
  const { frameCount, getFrame, seek } = playback;
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playheadRef = useRef<HTMLDivElement>(null);
  const peaks = canPlay ? media?.peaks : undefined;
  const spans = useMemo(() => drawnSpans(show.drawings), [show.drawings]);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (context) drawPeaks(context, { peaks: peaks ?? [], color: () => '#5c5c68', gap: 2 });
  }, [peaks]);

  useFrame(() => {
    const frame = getFrame();
    if (playheadRef.current) {
      playheadRef.current.style.left = `${(frame / Math.max(1, frameCount - 1)) * 100}%`;
    }
    boxRef.current?.setAttribute('aria-valuenow', (frame / FPS).toFixed(1));
  });

  const bind = useDrag(
    ({ xy: [x] }) => {
      const { left, width } = boxRef.current!.getBoundingClientRect();
      seek(clamp((x - left) / width) * (frameCount - 1));
    },
    { pointer: { keys: false } }
  );
  const percent = (frame: number) => `${(frame / frameCount) * 100}%`;

  return (
    <div
      {...bind()}
      ref={boxRef}
      role="slider"
      tabIndex={0}
      aria-label="Position in the song"
      aria-valuemin={0}
      aria-valuemax={Number((frameCount / FPS).toFixed(1))}
      title="Click or drag to move the playhead"
      className="relative h-9 cursor-pointer touch-none rounded-lg border bg-surface outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <canvas ref={canvasRef} width={1920} height={72} className="size-full" />
      {spans.map(({ from, to }) => (
        <span
          key={from}
          data-testid="drawn-span"
          className="absolute bottom-0.5 h-0.75 min-w-0.75 rounded-full bg-foreground"
          style={{ left: percent(from), width: percent(to - from) }}
        />
      ))}
      <div
        ref={playheadRef}
        className="pointer-events-none absolute -inset-y-0.5 -ml-px w-0.5 rounded-full bg-signal"
      />
    </div>
  );
}
