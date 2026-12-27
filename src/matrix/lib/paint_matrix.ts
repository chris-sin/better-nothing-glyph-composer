import type { Matrix } from './matrix';

const OFF_GREY = 28;
const DIMMEST_GREY = 40;
/** Dim LEDs look brighter than dim pixels on a screen. */
const LED_GAMMA = 0.6;

const greyOf = (level: number) =>
  level > 0 ? DIMMEST_GREY + (255 - DIMMEST_GREY) * (level / 255) ** LED_GAMMA : OFF_GREY;

/**
 * Draws the final levels with one canvas pixel per LED, which the `led-matrix` style turns into dots.
 * As a `ghost` only what is lit is drawn, to lay it over another picture.
 */
export function paintMatrix(
  canvas: HTMLCanvasElement,
  levels: ArrayLike<number>,
  { size, pixels }: Matrix,
  isGhost = false
): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  const image = context.createImageData(size, size);
  pixels.forEach(({ visible }, index) => {
    const level = levels[index];
    if (!visible || (isGhost && !(level > 0))) return;
    image.data.fill(greyOf(level), index * 4, index * 4 + 3);
    image.data[index * 4 + 3] = 255;
  });
  context.putImageData(image, 0, 0);
}
