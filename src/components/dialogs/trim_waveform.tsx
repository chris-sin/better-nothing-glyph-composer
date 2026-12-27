import { useDrag } from '@use-gesture/react';
import { type KeyboardEvent, useEffect, useRef } from 'react';
import { useFrame } from '@/hooks/use_frame';
import { drawPeaks } from '@/lib/draw_peaks';
import { clamp } from '@/lib/math';
import { moveTrim, type Range, type TrimPart } from '@/lib/trim';
import { TrimGrip } from './trim_grip';

const kWidth = 1280;
const kHeight = 256;
const kKeySteps: Record<string, number> = {
  ArrowLeft: -0.1,
  ArrowDown: -0.1,
  ArrowRight: 0.1,
  ArrowUp: 0.1,
  PageDown: -1,
  PageUp: 1,
  Home: -Infinity,
  End: Infinity
};

type Props = {
  peaks: number[];
  duration: number;
  range: Range;
  /** `isDone` is false while a drag is still going on. */
  onChange: (range: Range, isDone: boolean) => void;
  getTime: () => number;
  onSeek: (time: number) => void;
};

/** The song with a frame around the chosen part. Its ends and the frame itself can be dragged. */
export function TrimWaveform({ peaks, duration, range, onChange, getTime, onSeek }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playheadRef = useRef<HTMLDivElement>(null);
  const from = range.start / duration;
  const to = range.end / duration;

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;
    const color = (position: number) =>
      position >= from && position <= to ? '#f3f3f5' : '#4a4a55';
    drawPeaks(context, { peaks, color });
  }, [peaks, from, to]);

  useFrame(() => {
    playheadRef.current!.style.left = `${clamp(getTime() / duration) * 100}%`;
  });

  const seekTo = (clientX: number) => {
    const { left, width } = boxRef.current!.getBoundingClientRect();
    onSeek(clamp((clientX - left) / width) * duration);
  };

  // The arrow keys are handled below.
  const bind = useDrag(
    ({ args: [part], movement: [x], xy: [clientX], first, last, tap, memo }) => {
      const initial: Range = first || !memo ? range : memo;
      const seconds = (x / boxRef.current!.clientWidth) * duration;
      if (!tap) onChange(moveTrim(initial, part, seconds, duration), last);
      else if (part === 'whole') seekTo(clientX);
      return initial;
    },
    { pointer: { keys: false }, filterTaps: true }
  );

  const onKeyDown = (part: TrimPart) => (e: KeyboardEvent) => {
    const step = kKeySteps[e.key];
    if (!step) return;
    e.preventDefault();
    onChange(moveTrim(range, part, e.shiftKey ? step * 10 : step, duration), true);
  };

  return (
    <div className="rounded-2xl border bg-surface px-5 py-3">
      <div ref={boxRef} className="relative h-32 sm:h-36">
        <canvas
          ref={canvasRef}
          width={kWidth}
          height={kHeight}
          className="size-full cursor-pointer"
          onClick={(e) => seekTo(e.clientX)}
        />
        <div
          {...bind('whole')}
          data-testid="trim-part"
          title="Drag to move this part, click to play from here"
          className="absolute inset-y-0 cursor-grab touch-none border-y-2 border-foreground bg-foreground/5 active:cursor-grabbing"
          style={{ left: `${from * 100}%`, width: `${(to - from) * 100}%` }}
        />
        {(['start', 'end'] as const).map((part) => (
          <TrimGrip
            key={part}
            {...{ part, range, duration }}
            {...bind(part)}
            onKeyDown={onKeyDown(part)}
          />
        ))}
        <div
          ref={playheadRef}
          className="pointer-events-none absolute -inset-y-1 -ml-px w-0.5 rounded-full bg-signal"
        />
      </div>
    </div>
  );
}
