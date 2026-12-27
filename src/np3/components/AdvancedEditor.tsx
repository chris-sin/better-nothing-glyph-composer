import { Check, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Playback } from '../hooks/usePlayback';
import { createToneMap, type DisplaySettings } from '../lib/display_settings';
import { type Frame, MATRIX_SIZE, PIXELS } from '../lib/matrix';
import { DISPLAY_SLIDERS } from './display_sliders';
import FullscreenDialog from './FullscreenDialog';
import GlyphPreview from './GlyphPreview';
import LabeledSlider from '@/components/ui/labeled-slider';
import PlaybackPanel from './PlaybackPanel';

const UNIT_SIZE = 8;

interface AdvancedEditorProps {
  frame: Frame;
  settings: DisplaySettings;
  defaults: DisplaySettings;
  playback: Playback;
  onApply: (settings: DisplaySettings) => void;
  onClose: () => void;
}

/** Tries out display settings on the current frame. They only take effect on "Apply". */
export default function AdvancedEditor({
  frame,
  settings,
  defaults,
  playback,
  onApply,
  onClose
}: AdvancedEditorProps) {
  const [draft, setDraft] = useState(settings);

  return (
    <FullscreenDialog title="Advanced Video Editor" onClose={onClose}>
      <PlaybackPanel playback={playback} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="space-y-2 text-center">
            <h4 className="text-sm font-medium text-white">Glyph Matrix Preview</h4>
            <GlyphPreview frame={frame} settings={draft} size={MATRIX_SIZE * UNIT_SIZE} />
            <p className="text-xs text-white/50">
              How the video will appear on the Phone (3) LED matrix
            </p>
          </div>
          <div className="space-y-2">
            <h3 className="text-lg font-medium text-white">Live Preview</h3>
            <SquarePreview frame={frame} settings={draft} />
            <p className="text-xs text-white/50 text-center">
              Current frame: {playback.frameIndex + 1} / {playback.frameCount} | Adjust settings
              below to see real-time preview
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium text-white">Video Settings</h3>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDraft(defaults)}
                className="text-white border-white/20 hover:bg-white/10"
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                Reset
              </Button>
              <Button
                onClick={() => onApply(draft)}
                className="bg-white text-black hover:bg-white/90"
              >
                <Check className="h-4 w-4 mr-2" />
                Apply
              </Button>
            </div>
          </div>
          {DISPLAY_SLIDERS.map(({ key, ...slider }) => (
            <LabeledSlider
              key={key}
              {...slider}
              value={draft[key]}
              initial={defaults[key]}
              onChange={(value) => setDraft({ ...draft, [key]: value })}
            />
          ))}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium text-white">Inversion</span>
              <span className="text-xs text-white/50">{draft.inversion ? 'ON' : 'OFF'}</span>
            </div>
            <label className="flex items-center gap-2 text-sm text-white/70">
              <input
                type="checkbox"
                checked={draft.inversion}
                onChange={(event) => setDraft({ ...draft, inversion: event.target.checked })}
                className="w-4 h-4"
              />
              Invert colors
            </label>
          </div>
        </div>
      </div>
    </FullscreenDialog>
  );
}

/** The whole square frame, including the corners that have no LEDs. */
function SquarePreview({ frame, settings }: { frame: Frame; settings: DisplaySettings }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;
    const toneMap = createToneMap(settings);
    PIXELS.forEach(({ row, col }, index) => {
      const level = toneMap[frame[index]];
      context.fillStyle = `rgb(${level}, ${level}, ${level})`;
      context.fillRect(col * UNIT_SIZE, row * UNIT_SIZE, UNIT_SIZE, UNIT_SIZE);
    });
  }, [frame, settings]);

  return (
    <div className="border border-white/20 rounded-lg overflow-hidden bg-black flex justify-center">
      <canvas ref={canvasRef} width={MATRIX_SIZE * UNIT_SIZE} height={MATRIX_SIZE * UNIT_SIZE} />
    </div>
  );
}
