import { memo, useRef } from 'react';
import type { Effect } from '../effects/effect';
import type { EffectParams } from '../effects/params';
import { type PreviewSource, useTilePreview } from '../hooks/useTilePreview';
import MatrixCanvas from './MatrixCanvas';

interface EffectTileProps {
  effect: Effect;
  params: EffectParams;
  source: PreviewSource;
  isSelected: boolean;
}

/** An effect with a moving preview. The browser that contains it handles the click. */
export default memo(function EffectTile({ effect, params, source, isSelected }: EffectTileProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useTilePreview(canvasRef, effect, params, source);

  return (
    <button
      type="button"
      data-effect={effect.id}
      aria-pressed={isSelected}
      title={effect.description}
      className="group flex flex-col items-center gap-2 rounded-2xl outline-none"
    >
      <span className="w-full rounded-full border-2 border-transparent bg-black p-1 transition-colors group-hover:border-white/30 group-focus-visible:border-white/60 group-aria-pressed:border-white">
        <MatrixCanvas ref={canvasRef} />
      </span>
      <span className="text-center font-mono text-xs text-label group-hover:text-white group-aria-pressed:text-white">
        {effect.name}
      </span>
    </button>
  );
});
