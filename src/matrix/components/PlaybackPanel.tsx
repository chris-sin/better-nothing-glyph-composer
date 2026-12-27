import { Pause, Play, Square } from 'lucide-react';
import { Slider } from '@/components/ui/slider';
import type { Playback } from '../hooks/usePlayback';
import { FPS } from '../lib/matrix';
import ControlButton from './ControlButton';

/** Playback controls for the full screen dialogs, which cover the bar at the bottom. */
export default function PlaybackPanel({ playback }: { playback: Playback }) {
  const { isPlaying, progress, frameIndex, toggle, stop, seek } = playback;
  const PlayIcon = isPlaying ? Pause : Play;

  return (
    <div className="mb-6 p-4 bg-white/5 border border-white/10 rounded-lg">
      <h3 className="text-sm font-medium text-white text-center mb-3">Playback Controls</h3>
      <div className="flex justify-center items-center space-x-3">
        <ControlButton label={isPlaying ? 'Pause' : 'Play'} onClick={toggle} className="rounded-md">
          <PlayIcon className="h-4 w-4 mr-1" />
          {isPlaying ? 'Pause' : 'Play'}
        </ControlButton>
        <ControlButton label="Stop" onClick={stop} className="rounded-md">
          <Square className="h-4 w-4 mr-1" />
          Stop
        </ControlButton>
      </div>
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-white/70">
          <span>{Math.floor(frameIndex / FPS)}s</span>
          <span>{progress.toFixed(1)}%</span>
        </div>
        <Slider value={[progress]} onValueChange={([next]) => seek(next)} max={100} step={0.01} />
      </div>
    </div>
  );
}
