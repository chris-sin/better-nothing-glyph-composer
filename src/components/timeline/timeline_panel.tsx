import { Loader2 } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { usePlaybackKey } from '@/components/player/use_playback_key';
import { useWaveSurfer } from '@/components/player/use_wave_surfer';
import { useDemoPlayback } from '@/components/tour/use_demo_playback';
import { ResizeHandle } from '@/components/stage/resize_handle';
import { Transport } from '@/components/transport/transport';
import { Button } from '@/components/ui/button';
import type { Song } from '@/hooks/use_audio_project';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store';
import { TimelineEditor } from './timeline_editor';
import { usePlayhead } from './use_playhead';
import { useZoom } from './use_zoom';

type Props = { song: Song | null; onPick: () => void; onError: () => void };

/** The lower half of the editor: playback controls and the rows of blocks. */
export function TimelinePanel({ song, onPick, onError }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const waveRef = useRef<HTMLDivElement>(null);
  const playheadRef = useRef<HTMLDivElement>(null);
  const zoom = useAppStore((state) => state.zoom);
  const isPhoneFloating = useAppStore((state) => state.settings.isPhoneFloating);
  const { isFit, toggleFit } = useZoom(scrollRef);

  const movePlayhead = usePlayhead(scrollRef, playheadRef);
  const player = useWaveSurfer({
    containerRef: waveRef,
    url: song?.url,
    onPositionChange: movePlayhead,
    onError
  });
  useEffect(() => movePlayhead(), [zoom, player]); // eslint-disable-line react-hooks/exhaustive-deps
  usePlaybackKey(player);
  useDemoPlayback(player);

  const jump = (progress: number) => {
    if (!player || !scrollRef.current) return;
    player.seekTo(progress);
    const x = player.getDuration() * progress * zoom;
    scrollRef.current.scrollTo({
      left: x - scrollRef.current.clientWidth / 2,
      behavior: 'smooth'
    });
  };

  return (
    <>
      <ResizeHandle label="Timeline height" isHidden={isPhoneFloating} />
      <Transport player={player} onJump={jump} isFit={isFit} onToggleFit={toggleFit} />
      <div
        data-tour="timeline"
        className={cn(
          'relative flex min-h-0 flex-col border-t',
          isPhoneFloating
            ? 'flex-1 max-lg:max-h-[80dvh]'
            : 'shrink-0 max-lg:max-h-[50dvh] lg:h-(--panel-height)'
        )}
      >
        <TimelineEditor {...{ scrollRef, waveRef, playheadRef }} isReady={player !== null} />
        {!player && (
          <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-background/60 p-4 text-center">
            {song ? (
              <Loader2 className="size-6 animate-spin" aria-label="Loading the song" />
            ) : (
              <>
                <p className="text-sm">Your blocks go here, one row for each light.</p>
                <Button onClick={onPick}>Choose a song</Button>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
