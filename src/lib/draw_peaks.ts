type Bars = {
  peaks: number[];
  color: (position: number) => string;
  /** Space between two bars, in canvas pixels. */
  gap?: number;
};

/** Draws loudness as rounded bars. `color` gets the position of a bar, from 0 to 1. */
export function drawPeaks(context: CanvasRenderingContext2D, { peaks, color, gap = 3 }: Bars) {
  const { width, height } = context.canvas;
  const max = Math.max(...peaks) || 1;
  const step = width / peaks.length;
  context.clearRect(0, 0, width, height);
  peaks.forEach((peak, i) => {
    const size = Math.max(height / 40, (peak / max) * height * 0.8);
    context.fillStyle = color((i + 0.5) / peaks.length);
    context.beginPath();
    context.roundRect(i * step + 1, (height - size) / 2, step - gap, size, 3);
    context.fill();
  });
}
