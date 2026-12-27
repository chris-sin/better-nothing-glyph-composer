import { Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { EffectParams } from '../../effects/params';
import type { MatrixEditor } from '../../hooks/use_matrix_editor';
import { FPS } from '../../lib/matrix';

/** Played before the Out animation, to see what it takes away. */
const LEAD_IN_SECONDS = 1;

type Props = { editor: MatrixEditor; params: EffectParams };

/** Buttons that jump to where the In and Out animations are. */
export function TransitionPreview({ editor, params: { intro, outro, outroTime } }: Props) {
  const { playback, isReady } = editor;
  const spots = [
    { label: 'Play In', isUsed: intro > 0, frame: 0 },
    {
      label: 'Play Out',
      isUsed: outro > 0,
      frame: playback.frameCount - Math.round((outroTime + LEAD_IN_SECONDS) * FPS)
    }
  ].filter(({ isUsed }) => isUsed);
  if (spots.length === 0) return null;

  return (
    <div className="flex gap-2">
      {spots.map(({ label, frame }) => (
        <Button
          key={label}
          variant="outline"
          size="sm"
          disabled={!isReady}
          className="flex-1"
          onClick={() => playback.playFrom(frame)}
        >
          <Play /> {label}
        </Button>
      ))}
    </div>
  );
}
