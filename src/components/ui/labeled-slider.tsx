import { RotateCcw } from 'lucide-react';
import { type ReactNode, useRef } from 'react';
import { Slider } from '@/components/ui/slider';

/** Dragging this close to the initial value (as a share of the range) lands on it. */
const SNAP = 0.03;
const THUMB_PX = 20;

interface LabeledSliderProps {
  label: string;
  icon?: ReactNode;
  value: number;
  /** Marked on the track, and what the reset button goes back to. */
  initial: number;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  onChange: (value: number) => void;
  className?: string;
}

export default function LabeledSlider({
  label,
  icon,
  value,
  initial,
  min,
  max,
  step,
  format,
  onChange,
  className = ''
}: LabeledSliderProps) {
  // The arrow keys must be able to move away from the initial value in small steps.
  const isDragging = useRef(false);
  const change = (next: number) =>
    onChange(isDragging.current && Math.abs(next - initial) <= (max - min) * SNAP ? initial : next);
  const mark = (initial - min) / (max - min);

  return (
    <div className={`flex flex-col gap-3 ${className}`}>
      <div className="flex h-5 items-center gap-2 text-sm">
        {icon}
        <span className="flex-1">{label}</span>
        {value !== initial && (
          <button
            type="button"
            aria-label={`Reset ${label}`}
            title={`Reset to ${format(initial)}`}
            onClick={() => onChange(initial)}
            className="rounded-full p-1 text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3.5" />
          </button>
        )}
        <span className="font-mono text-xs tabular-nums">{format(value)}</span>
      </div>
      <div className="relative">
        <span
          className="absolute top-1/2 h-4 w-0.5 -translate-1/2 rounded-full bg-muted-foreground"
          style={{ left: `calc(${mark * 100}% + ${(0.5 - mark) * THUMB_PX}px)` }}
        />
        <Slider
          aria-label={label}
          {...{ min, max, step }}
          value={[value]}
          onPointerDown={() => (isDragging.current = true)}
          onValueChange={([next]) => change(next)}
          onKeyDown={() => (isDragging.current = false)}
        />
      </div>
    </div>
  );
}
