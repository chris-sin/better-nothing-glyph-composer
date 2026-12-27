import type { Matrix } from './matrix';

const OFF_GREY = 28;
const DIMMEST_GREY = 40;
/** Dim LEDs look brighter than dim pixels on a screen. */
const LED_GAMMA = 0.6;

const greyOf = (level: number) =>
  level > 0 ? DIMMEST_GREY + (255 - DIMMEST_GREY) * (level / 255) ** LED_GAMMA : OFF_GREY;

/**
 * Draws the final levels with one canvas pixel per LED, which the `led-matrix` style turns into dots.
 * With a `tint` only what is lit is drawn, in that colour, to lay it over another picture.
 */
export function paintMatrix(
  canvas: HTMLCanvasElement,
  levels: ArrayLike<number>,
  { size, pixels }: Matrix,
  tint?: readonly [number, number, number]
): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  const image = context.createImageData(size, size);
  pixels.forEach(({ visible }, index) => {
    const level = levels[index];
    if (!visible || (tint && !(level > 0))) return;
    const grey = greyOf(level);
    image.data.set([...(tint ?? [grey, grey, grey]), 255], index * 4);
  });
  context.putImageData(image, 0, 0);
}
