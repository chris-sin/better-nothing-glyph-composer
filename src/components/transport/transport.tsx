import {
  FoldHorizontal,
  SkipBack,
  SkipForward,
  UnfoldHorizontal,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { useRef } from 'react';
import type WaveSurfer from 'wavesurfer.js';
import { IconButton } from '@/components/ui/icon-button';
import { PlayButton } from '@/components/ui/play-button';
import { useFrame } from '@/hooks/use_frame';
import { session } from '@/lib/session';
import { formatSeconds } from '@/lib/time';
import { useAppStore } from '@/store';
import { EditCommands } from './edit_commands';

/** Each click plays slower, and then at the normal speed again. */
const kSlower: Record<number, number> = { 1: 0.75, 0.75: 0.5 };

function Timecode() {
  const duration = useAppStore((state) => state.audioDuration);
  const ref = useRef<HTMLSpanElement>(null);
  useFrame(() => {
    if (ref.current) ref.current.textContent = formatSeconds(session.audioPosition / 1000);
  });
  return (
    <div className="mx-2 whitespace-nowrap font-mono text-[13px] tabular-nums">
      <span ref={ref} />
      <span className="text-muted-foreground"> / {formatSeconds(duration / 1000)}</span>
    </div>
  );
}

type Props = {
  /** Null until a song is ready to play. */
  player: WaveSurfer | null;
  onJump: (progress: number) => void;
  /** Whether the whole song is in view, so that the button leads back. */
  isFit: boolean;
  onToggleFit: () => void;
};

/** Playback, editing and zoom buttons between the phone and the timeline. */
export function Transport({ player, onJump, isFit, onToggleFit }: Props) {
  const isPlaying = useAppStore((state) => state.isPlaying);
  const speed = useAppStore((state) => state.settings.audioSpeed);
  const { zoomIn, zoomOut, updateSettings } = useAppStore.getState();
  const isDisabled = !player;

  return (
    <div
      data-tour="tools"
      className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 max-lg:border-t py-2 sm:px-6"
    >
      <div className="flex items-center gap-1 [&>:first-child]:mr-1">
        <PlayButton
          label="Toggle play or pause button"
          {...{ isPlaying, isDisabled }}
          onClick={() => player?.playPause()}
        />
        <IconButton
          title="Jump to start"
          Icon={SkipBack}
          disabled={isDisabled}
          onClick={() => onJump(0)}
        />
        {/* Slightly before the end, so that pressing play is still audible. */}
        <IconButton
          title="Jump to end"
          Icon={SkipForward}
          disabled={isDisabled}
          onClick={() => onJump(0.96)}
        />
        <Timecode />
        <button
          type="button"
          title="Playback speed. The exported ringtone always plays at 1×."
          aria-label={`Playback speed ${speed}×`}
          disabled={isDisabled}
          onClick={() => updateSettings({ audioSpeed: kSlower[speed] ?? 1 })}
          className="h-7 min-w-12 rounded-full max-lg:hidden border px-2 font-mono text-xs text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-35"
        >
          {speed}×
        </button>
      </div>
      <div className="flex gap-3 max-sm:order-last max-sm:gap-1 max-sm:w-full max-sm:justify-between">
        <EditCommands />
      </div>
      <div className="flex">
        <IconButton
          title="Zoom out timeline"
          Icon={ZoomOut}
          disabled={isDisabled}
          onClick={zoomOut}
        />
        <IconButton title="Zoom in timeline" Icon={ZoomIn} disabled={isDisabled} onClick={zoomIn} />
        <IconButton
          title={isFit ? 'Back to the previous zoom' : 'Fit the whole song'}
          Icon={isFit ? UnfoldHorizontal : FoldHorizontal}
          disabled={isDisabled}
          onClick={onToggleFit}
        />
      </div>
    </div>
  );
}
