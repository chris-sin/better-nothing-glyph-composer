import { memo, useRef } from 'react';
import type { Effect } from '../../effects/effect';
import type { EffectParams } from '../../effects/params';
import { type PreviewSource, useTilePreview } from '../../hooks/use_tile_preview';
import { MatrixCanvas } from '../stage/matrix_canvas';

interface EffectTileProps {
  effect: Effect;
  params: EffectParams;
  source: PreviewSource;
  isSelected: boolean;
}

/** An effect with a moving preview. The browser that contains it handles the click. */
export const EffectTile = memo(function EffectTile(props: EffectTileProps) {
  const { effect, params, source, isSelected } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useTilePreview(canvasRef, effect, params, source);

  return (
    <button
      type="button"
      data-effect={effect.id}
      aria-pressed={isSelected}
      title={effect.description}
      className="group flex flex-col items-center gap-1.5 rounded-2xl outline-none"
    >
      <span className="w-full rounded-full border-2 border-transparent bg-black p-1 group-hover:border-line-strong group-focus-visible:border-ring group-aria-pressed:border-foreground">
        <MatrixCanvas key={source.matrix.size} ref={canvasRef} matrix={source.matrix} />
      </span>
      <span className="text-center text-xs leading-tight text-muted-foreground group-hover:text-foreground group-aria-pressed:font-semibold group-aria-pressed:text-foreground">
        {effect.name}
      </span>
    </button>
  );
});
