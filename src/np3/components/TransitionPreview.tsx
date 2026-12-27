import { Play } from 'lucide-react';
import type { EffectParams } from '../effects/params';
import { FPS } from '../lib/matrix';
import ControlButton from './ControlButton';

/** Played before the Out animation, to see what it takes away. */
const LEAD_IN_SECONDS = 1;

interface TransitionPreviewProps {
  params: EffectParams;
  frameCount: number;
  disabled: boolean;
  onPlayFrom: (frame: number) => void;
}

/** Buttons that jump to where the In and Out animations are. */
export default function TransitionPreview({
  params: { intro, outro, outroTime },
  frameCount,
  disabled,
  onPlayFrom
}: TransitionPreviewProps) {
  const spots = [
    { label: 'Play In', isUsed: intro > 0, frame: 0 },
    {
      label: 'Play Out',
      isUsed: outro > 0,
      frame: Math.max(0, frameCount - Math.round((outroTime + LEAD_IN_SECONDS) * FPS))
    }
  ].filter(({ isUsed }) => isUsed);
  if (spots.length === 0) return null;

  return (
    <div className="flex gap-2">
      {spots.map(({ label, frame }) => (
        <ControlButton
          key={label}
          label={label}
          disabled={disabled}
          className="flex-1"
          onClick={() => onPlayFrom(frame)}
        >
          <Play className="mr-2 size-3" />
          {label}
        </ControlButton>
      ))}
    </div>
  );
}
