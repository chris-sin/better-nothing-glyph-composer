import {
  ChevronLeft,
  ChevronRight,
  Download,
  Pause,
  Play,
  Settings,
  Square,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { JobProgress } from '../hooks/useJob';
import type { Playback } from '../hooks/usePlayback';
import ControlButton from './ControlButton';

interface ControlBarProps {
  playback: Playback;
  jobProgress: JobProgress | null;
  durationMs: number;
  onClose: () => void;
  onSave: () => void;
  onOpenAdvancedEditor: () => void;
}

export default function ControlBar({
  playback,
  jobProgress,
  durationMs,
  onClose,
  onSave,
  onOpenAdvancedEditor
}: ControlBarProps) {
  const { frameIndex, frameCount, progress, isPlaying, speed } = playback;
  const isBusy = jobProgress !== null;

  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 floating-controls rounded-2xl p-4 shadow-2xl space-y-3 min-w-[90vw] max-w-4xl">
      {jobProgress && (
        <p className="text-center text-xs text-white/70 font-mono animate-pulse">
          Processing: {jobProgress.percent.toFixed(0)}%
        </p>
      )}

      <div className="flex items-center space-x-3">
        <ControlButton
          label="Previous frame"
          onClick={() => playback.step(-1)}
          disabled={frameIndex <= 0 || isBusy}
        >
          <ChevronLeft className="h-3 w-3" />
        </ControlButton>
        <div className="flex items-center space-x-3 flex-1 min-w-0">
          <input
            type="range"
            min="0"
            max="100"
            step="any"
            aria-label="Position"
            value={progress}
            onChange={(event) => playback.seek(event.target.valueAsNumber)}
            className="w-full h-2 rounded-lg appearance-none cursor-pointer slider"
            style={{
              background: `linear-gradient(to right, white ${progress}%, rgb(255 255 255 / 0.1) ${progress}%)`
            }}
          />
          <span className="text-xs text-white/70 min-w-12 shrink-0 font-mono">
            {Math.floor((progress / 100) * (durationMs / 1000))}s
          </span>
        </div>
        <ControlButton
          label="Next frame"
          onClick={() => playback.step(1)}
          disabled={frameIndex >= frameCount - 1 || isBusy}
        >
          <ChevronRight className="h-3 w-3" />
        </ControlButton>
      </div>

      <div className="flex flex-wrap justify-center gap-2 items-center">
        <ControlButton
          label={isPlaying ? 'Pause playback' : 'Play video'}
          onClick={playback.toggle}
        >
          {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
        </ControlButton>
        <ControlButton label="Stop playback" onClick={playback.stop}>
          <Square className="h-3 w-3" />
        </ControlButton>
        <ControlButton label="Close video" onClick={onClose}>
          <X className="h-3 w-3" />
        </ControlButton>
        <ControlButton
          label="Open Advanced Editor"
          title="Open Advanced Editor (Ctrl/Cmd + E) - Adjust gamma, brightness and contrast"
          onClick={onOpenAdvancedEditor}
          disabled={isBusy}
          className="px-4 py-2"
        >
          <Settings className="h-4 w-4 mr-2" />
          Advanced Editor
        </ControlButton>
        <Button
          size="sm"
          onClick={onSave}
          disabled={isBusy}
          className="bg-white text-black hover:bg-gray-200 focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-black focus:outline-hidden active:scale-95 transition-all duration-200 button-hover rounded-xl px-4 py-2 shadow-lg border-2 border-white font-mono"
          title="Save as .ogg with pixel data"
          aria-label="Save video"
        >
          <Download className="h-4 w-4 mr-2" />
          Save
        </Button>
        <div className="flex items-center space-x-2 ml-2">
          <input
            type="range"
            min="0.1"
            max="2"
            step="0.1"
            aria-label="Playback speed"
            value={speed}
            onChange={(event) => playback.setSpeed(event.target.valueAsNumber)}
            className="w-16 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer slider"
          />
          <span className="text-xs text-white/70 min-w-8 font-mono">{speed}x</span>
        </div>
      </div>
    </div>
  );
}
