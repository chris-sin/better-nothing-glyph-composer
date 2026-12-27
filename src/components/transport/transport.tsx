import { FoldHorizontal, UnfoldHorizontal, ZoomIn, ZoomOut } from 'lucide-react';
import type WaveSurfer from 'wavesurfer.js';
import { IconButton } from '@/components/ui/icon-button';
import { session } from '@/lib/session';
import { useAppStore } from '@/store';
import { EditCommands } from './edit_commands';
import { PlaybackControls } from './playback_controls';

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
  const duration = useAppStore((state) => state.audioDuration);
  const speed = useAppStore((state) => state.settings.audioSpeed);
  const { zoomIn, zoomOut, updateSettings } = useAppStore.getState();
  const isDisabled = !player;

  return (
    <div
      data-tour="tools"
      className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 max-lg:border-t py-2 sm:px-6"
    >
      <PlaybackControls
        {...{ isPlaying, isDisabled, speed, onJump }}
        duration={duration / 1000}
        getSeconds={() => session.audioPosition / 1000}
        onToggle={() => player?.playPause()}
        onChangeSpeed={(audioSpeed) => updateSettings({ audioSpeed })}
      />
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
