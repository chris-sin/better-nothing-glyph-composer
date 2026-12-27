import { Settings } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { DisplaySettings } from '../lib/display_settings';
import { type Frame, MATRIX_SIZE } from '../lib/matrix';
import ControlButton from './ControlButton';
import GlyphPreview from './GlyphPreview';

const UNIT_SIZE = 20;
const ZOOM_STEP = 0.25;

interface GlyphDisplayProps {
  frame: Frame;
  frameIndex: number;
  settings: DisplaySettings;
  onOpenSettings: () => void;
}

export default function GlyphDisplay({
  frame,
  frameIndex,
  settings,
  onOpenSettings
}: GlyphDisplayProps) {
  const [zoom, setZoom] = useState(0.75);

  return (
    <div className="space-y-4 max-xl:order-first">
      <div className="flex items-center justify-center space-x-2">
        <h3 className="text-lg sm:text-xl lg:text-2xl font-semibold text-center font-[ndot] tracking-wider uppercase">
          Phone (3) Glyph Display
        </h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenSettings}
          className="text-white hover:text-white hover:bg-white/10 transition-all duration-200 button-hover rounded-xl"
          title="Open dot matrix settings"
          aria-label="Open dot matrix settings"
        >
          <Settings className="h-4 w-4" />
        </Button>
      </div>
      <div className="flex justify-center pt-3">
        <GlyphPreview frame={frame} settings={settings} size={MATRIX_SIZE * UNIT_SIZE * zoom} />
      </div>
      <p className="text-center text-base text-white/50 font-mono font-medium">
        Current frame: {frameIndex}
      </p>
      <div className="flex justify-center items-center space-x-3">
        <ControlButton label="Zoom out" onClick={() => setZoom(Math.max(0.5, zoom - ZOOM_STEP))}>
          -
        </ControlButton>
        <span className="text-xs text-white/70 min-w-12 font-mono">{zoom * 100}%</span>
        <ControlButton label="Zoom in" onClick={() => setZoom(Math.min(3, zoom + ZOOM_STEP))}>
          +
        </ControlButton>
      </div>
    </div>
  );
}
