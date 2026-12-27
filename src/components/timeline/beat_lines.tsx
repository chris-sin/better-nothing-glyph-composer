import { beatStep } from '@/lib/snap';
import { useAppStore } from '@/store';

/** Faint lines on the beats of the song. */
export function BeatLines() {
  const zoom = useAppStore((state) => state.zoom);
  const { bpm, beatOffset, hasBeatGrid } = useAppStore((state) => state.settings);
  if (!hasBeatGrid) return null;

  const toPixels = (milis: number) => (milis / 1000) * zoom;
  const beat = 60_000 / bpm;
  const lines = (step: number, color: string) => ({
    image: `linear-gradient(to right, ${color} 1px, transparent 1px)`,
    size: `${toPixels(step)}px 100%`
  });
  const layers = [
    lines(Math.max(beat, beatStep(bpm, zoom)), 'rgb(255 255 255 / 0.13)'),
    lines(beatStep(bpm, zoom), 'rgb(255 255 255 / 0.05)')
  ];
  return (
    <div
      data-beat-lines
      className="pointer-events-none absolute inset-0"
      style={{
        backgroundImage: layers.map((layer) => layer.image).join(),
        backgroundSize: layers.map((layer) => layer.size).join(),
        backgroundPositionX: toPixels(beatOffset)
      }}
    />
  );
}

/** Shows what a dragged block lines up with. */
export function SnapLine() {
  const left = useAppStore((state) =>
    state.snapLine === null ? null : (state.snapLine / 1000) * state.zoom
  );
  if (left === null) return null;
  return (
    <div
      data-snap-line
      className="pointer-events-none absolute inset-y-0 z-10 w-px bg-signal-strong"
      style={{ left }}
    />
  );
}
