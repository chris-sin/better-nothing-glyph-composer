import type { Field } from './field';
import { hash01, wrap } from './math';
import { drawSprite } from './pixel_art';
import { FONT_HEIGHT, glyphOf, hasGlyph } from './pixel_font';

interface RainOptions {
  /** Width and height of the field. */
  size: number;
  text: string;
  /** Letters, or single pixels. */
  asLetters: boolean;
  /** Whether each stream spells the text; otherwise its letters are picked at random. */
  isSpelled: boolean;
  /** Share of the columns that have a stream at the same time. */
  density: number;
  /** Letters that follow the lowest one. */
  trail: number;
}

const STREAMS_PER_COLUMN = 2;

/** The letters and digits that the font has, with single spaces. */
const printable = (text: string) =>
  [...text.toUpperCase()]
    .filter((letter) => /\s/.test(letter) || (/[\p{L}\p{N}]/u.test(letter) && hasGlyph(letter)))
    .join('')
    .trim()
    .replace(/\s+/g, ' ') || '01';

/** Streams of letters that fall down the matrix, brightest at the bottom. */
export function createLetterRain(options: RainOptions) {
  const { size, text, asLetters, isSpelled, density, trail } = options;
  const letters = printable(text);
  const picks = letters.replaceAll(' ', '');
  const pitch = asLetters ? 4 : 1;
  const columns = Math.ceil(size / pitch);
  const left = Math.trunc((size - (columns * pitch - 1)) / 2);
  const rowsPerLetter = asLetters ? FONT_HEIGHT + 1 : 1;
  const spelledLength = Math.max(2, Math.min(12, letters.length));
  const length = asLetters ? (isSpelled ? spelledLength : trail + 1) : trail * 3 + 1;
  const fade = isSpelled ? 0.86 : 0.75;
  /** Rows a stream travels, including the pause after it. */
  const span = size + (length + 3) * rowsPerLetter;

  const letterAt = (column: number, stream: number, cycle: number, j: number, fallen: number) => {
    if (isSpelled) return letters[wrap(length - 1 - j, letters.length)];
    const isChanging = j > 0 && hash01(column * 13 + j, cycle) > 0.6;
    const change = isChanging ? Math.floor(fallen / (rowsPerLetter * 2)) : 0;
    const random = hash01(column * 7 + stream * 101 + j, cycle * 17 + change);
    return picks[Math.min(Math.floor(random * picks.length), picks.length - 1)];
  };

  const levelOf = (j: number) =>
    (j === 0 ? 1 : 0.6 * fade ** (j - 1)) * (j === length - 1 && !isSpelled ? 0.5 : 1);

  const drawColumn = (field: Field, column: number, distance: number, level: number) => {
    const pace = 0.7 + 0.6 * hash01(column, 11);
    for (let stream = 0; stream < STREAMS_PER_COLUMN; stream++) {
      const fallen =
        distance * pace + hash01(column, 23 + stream) * span + (stream * span) / STREAMS_PER_COLUMN;
      const cycle = Math.floor(fallen / span);
      if (hash01(column * 31 + stream, cycle * 7) > density) continue;
      const lowest = Math.floor(fallen - cycle * span) - rowsPerLetter;
      for (let j = 0; j < length; j++) {
        const y = lowest - j * rowsPerLetter;
        const x = left + column * pitch;
        if (!asLetters) field.put(x, y, level * levelOf(j));
        else {
          const letter = letterAt(column, stream, cycle, j, fallen);
          if (letter !== ' ') drawSprite(field, glyphOf(letter), x, y, level * levelOf(j));
        }
      }
    }
  };

  return { columns, drawColumn };
}
