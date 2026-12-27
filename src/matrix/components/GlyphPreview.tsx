import { useEffect, useMemo, useRef } from 'react';
import { applyToneMap, createToneMap, type DisplaySettings } from '../lib/display_settings';
import type { Frame } from '../lib/matrix';
import { paintMatrix } from '../lib/paint_matrix';
import MatrixCanvas from './MatrixCanvas';

interface GlyphPreviewProps {
  frame: Frame;
  settings: DisplaySettings;
  /** Width and height on screen. */
  size: number;
}

/** Shows a frame as the phone will, using the same levels as the exported file. */
export default function GlyphPreview({ frame, settings, size }: GlyphPreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const toneMap = useMemo(() => createToneMap(settings), [settings]);
  const litCount = applyToneMap(frame, toneMap).filter((level) => level > 0).length;

  useEffect(() => {
    if (canvasRef.current) paintMatrix(canvasRef.current, frame, toneMap);
  }, [frame, toneMap]);

  return (
    <div className="flex max-w-full flex-col items-center gap-3">
      <div
        className="max-w-full rounded-full border border-white/15 bg-black p-[2%]"
        style={{ width: size }}
      >
        <MatrixCanvas ref={canvasRef} />
      </div>
      <p className="text-center font-mono text-xs text-label">
        {settings.inversion && 'Inverted · '}Lit pixels: {litCount}
      </p>
    </div>
  );
}
