import { SkipBack, SkipForward } from 'lucide-react';
import { type ReactNode, useRef } from 'react';
import { IconButton } from '@/components/ui/icon-button';
import { PlayButton } from '@/components/ui/play-button';
import { useFrame } from '@/hooks/use_frame';
import { formatSeconds } from '@/lib/time';

/** Each click plays slower, and then at the normal speed again. */
const kSlower: Record<number, number> = { 1: 0.75, 0.75: 0.5 };
/** Slightly before the end, so that pressing play is still audible. */
const kNearEnd = 0.96;

type Props = {
  isPlaying: boolean;
  isDisabled: boolean;
  /** In seconds. */
  duration: number;
  getSeconds: () => number;
  speed: number;
  onToggle: () => void;
  /** Receives a share of the song. */
  onJump: (progress: number) => void;
  onChangeSpeed: (speed: number) => void;
  /** More buttons after the time. */
  children?: ReactNode;
};

/** Play, jump, time and speed. */
export function PlaybackControls(props: Props) {
  const { isPlaying, isDisabled, duration, getSeconds, speed, children } = props;
  const { onToggle, onJump, onChangeSpeed } = props;
  const timeRef = useRef<HTMLSpanElement>(null);
  useFrame(() => {
    if (timeRef.current) timeRef.current.textContent = formatSeconds(getSeconds());
  });

  return (
    <div className="flex items-center gap-1 [&>:first-child]:mr-1">
      <PlayButton
        label="Toggle play or pause button"
        {...{ isPlaying, isDisabled }}
        onClick={onToggle}
      />
      <IconButton
        title="Jump to start"
        Icon={SkipBack}
        disabled={isDisabled}
        onClick={() => onJump(0)}
      />
      <IconButton
        title="Jump to end"
        Icon={SkipForward}
        disabled={isDisabled}
        onClick={() => onJump(kNearEnd)}
      />
      <div className="mx-2 whitespace-nowrap font-mono text-[13px] tabular-nums">
        <span ref={timeRef} />
        <span className="text-muted-foreground"> / {formatSeconds(duration)}</span>
      </div>
      <button
        type="button"
        title="Playback speed. The exported ringtone always plays at 1×."
        aria-label={`Playback speed ${speed}×`}
        disabled={isDisabled}
        onClick={() => onChangeSpeed(kSlower[speed] ?? 1)}
        className="h-7 min-w-12 rounded-full max-lg:hidden border px-2 font-mono text-xs text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-35"
      >
        {speed}×
      </button>
      {children}
    </div>
  );
}
