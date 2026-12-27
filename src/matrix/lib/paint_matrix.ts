import { applyToneMap } from './display_settings';
import { type Frame, MATRIX_SIZE, PIXELS } from './matrix';

const OFF_GREY = 28;
const DIMMEST_GREY = 40;
/** Dim LEDs look brighter than dim pixels on a screen. */
const LED_GAMMA = 0.6;

const greyOf = (level: number) =>
  level > 0 ? DIMMEST_GREY + (255 - DIMMEST_GREY) * (level / 255) ** LED_GAMMA : OFF_GREY;

/** Draws a frame with one canvas pixel per LED. The `led-matrix` style turns those into dots. */
export function paintMatrix(canvas: HTMLCanvasElement, frame: Frame, toneMap: number[]): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  const image = context.createImageData(MATRIX_SIZE, MATRIX_SIZE);
  applyToneMap(frame, toneMap).forEach((level, index) => {
    if (!PIXELS[index].visible) return;
    image.data.fill(greyOf(level), index * 4, index * 4 + 3);
    image.data[index * 4 + 3] = 255;
  });
  context.putImageData(image, 0, 0);
}
