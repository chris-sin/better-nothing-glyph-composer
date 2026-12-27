import { clamp } from './math';
import { FONT_HEIGHT, glyphOf } from './pixel_font';

/** Text as the share (0-1) of each pixel that is covered. */
export interface TextBitmap {
  width: number;
  height: number;
  coverage: Float32Array;
}

/** How the browser draws each typeface. The first one is built in. */
const TYPEFACES: Record<string, { font: string; squeeze?: number }> = {
  Pixel: { font: '' },
  Sans: { font: 'bold 100px sans-serif' },
  Condensed: { font: 'bold 100px sans-serif', squeeze: 0.75 },
  Serif: { font: 'bold 100px serif' },
  Handwritten: { font: 'bold 100px "Snell Roundhand", "Segoe Script", cursive' },
  Casual: { font: '100px "Comic Sans MS", "Comic Neue", cursive' },
  Ndot: { font: '100px ndot, monospace' }
};
export const FONTS = Object.keys(TYPEFACES);

/** Text is drawn this much larger and then averaged, which gives soft edges. */
const OVERSAMPLING = 8;

/** Without a canvas (in tests) every typeface falls back to the built-in one. */
export const isPixelFont = (font: number) => font === 0 || typeof OffscreenCanvas === 'undefined';

/** Draws text with capitals `height` pixels high, squeezed if it is wider than `maxWidth`. */
export function drawText(
  text: string,
  font: number,
  height: number,
  maxWidth = Infinity
): TextBitmap {
  if (!text.trim()) return emptyBitmap(Math.ceil(height / 2), height);
  return isPixelFont(font)
    ? drawPixelText(text, Math.max(1, Math.floor(height / FONT_HEIGHT)))
    : drawTypeface(text, TYPEFACES[FONTS[font]], height, maxWidth);
}

const emptyBitmap = (width: number, height: number): TextBitmap => ({
  width,
  height,
  coverage: new Float32Array(width * height)
});

function drawPixelText(text: string, scale: number): TextBitmap {
  const glyphs = [...text].map(glyphOf);
  const rows = Array.from({ length: FONT_HEIGHT }, (_, y) => glyphs.map((g) => g[y]).join('.'));
  const bitmap = emptyBitmap(rows[0].length * scale, FONT_HEIGHT * scale);
  bitmap.coverage.forEach((_, i) => {
    const [x, y] = [i % bitmap.width, Math.floor(i / bitmap.width)];
    const isLit = rows[Math.floor(y / scale)][Math.floor(x / scale)] === '#';
    bitmap.coverage[i] = Number(isLit);
  });
  return bitmap;
}

function drawTypeface(
  text: string,
  { font, squeeze = 1 }: { font: string; squeeze?: number },
  height: number,
  maxWidth: number
): TextBitmap {
  const large = height * OVERSAMPLING;
  const context = new OffscreenCanvas(1, large).getContext('2d', { willReadFrequently: true })!;
  context.font = font;
  const capital = context.measureText('H').actualBoundingBoxAscent;
  const { width: advance, actualBoundingBoxDescent } = context.measureText(text);
  const descender = clamp(actualBoundingBoxDescent, 0, capital);
  const scale = large / (capital + descender);

  const naturalWidth = Math.ceil((advance * scale * squeeze) / OVERSAMPLING);
  const width = clamp(naturalWidth, 1, maxWidth);
  // Resizing a canvas also resets its state.
  context.canvas.width = width * OVERSAMPLING;
  context.scale(scale * squeeze * (width / naturalWidth), scale);
  context.font = font;
  context.fillText(text, 0, capital);

  const { data } = context.getImageData(0, 0, width * OVERSAMPLING, large);
  const bitmap = emptyBitmap(width, height);
  for (let i = 3; i < data.length; i += 4) {
    const [x, y] = [
      ((i - 3) / 4) % (width * OVERSAMPLING),
      Math.floor(i / 4 / width / OVERSAMPLING)
    ];
    bitmap.coverage[Math.floor(y / OVERSAMPLING) * width + Math.floor(x / OVERSAMPLING)] +=
      data[i] / 255 / OVERSAMPLING ** 2;
  }
  bitmap.coverage = bitmap.coverage.map(firmUp);
  return bitmap;
}

/** Half-covered pixels become part of the stroke and faint ones disappear, so letters stay sharp. */
function firmUp(coverage: number): number {
  const t = clamp((coverage - 0.12) / 0.5);
  return t * t * (3 - 2 * t);
}
