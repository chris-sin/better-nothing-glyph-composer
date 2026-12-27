import type { Field } from '../../draw/field';
import { drawText, FONTS, isPixelFont, type TextBitmap } from '../../draw/text_bitmap';
import { FONT_HEIGHT } from '../../draw/pixel_font';
import { FPS, MATRIX_SIZE } from '../../lib/matrix';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import { defineEffect, type Effect } from '../effect';
import { choice, count, percent } from '../params';
import { defineRain } from '../rain_effect';

const LARGE_LETTERS = 15;
/** Dark time between two letters, so that a double letter does not look like one. */
const PAUSE_MS = 120;
const FAINTEST = 0.06;

function drawBitmap(field: Field, { width, coverage }: TextBitmap, left: number, top: number) {
  coverage.forEach((level, i) => {
    if (level > FAINTEST) field.put(left + (i % width), top + Math.floor(i / width), level);
  });
}

const drawCentred = (field: Field, bitmap: TextBitmap) =>
  drawBitmap(
    field,
    bitmap,
    Math.trunc((MATRIX_SIZE - bitmap.width) / 2),
    Math.trunc((MATRIX_SIZE - bitmap.height) / 2)
  );

type DrawText = (field: Field, milliseconds: number) => void;

/** Moves the text from right to left, 7 to 42 pixels per second. */
const scroll = (bitmap: TextBitmap, speed: number): DrawText => {
  const msPerPixel = 150 - (speed - 1) * 14;
  return (field, milliseconds) => {
    const moved = Math.floor(milliseconds / msPerPixel) % (MATRIX_SIZE + bitmap.width);
    drawBitmap(field, bitmap, MATRIX_SIZE - moved, Math.trunc((MATRIX_SIZE - bitmap.height) / 2));
  };
};

/** Shows one page after the other, 1.6 to 0.4 seconds each. */
const flip = (pages: ((field: Field) => void)[], speed: number): DrawText => {
  const msPerPage = 1600 - (speed - 1) * 133;
  return (field, milliseconds) => {
    const page = Math.floor(milliseconds / msPerPage) % pages.length;
    if (milliseconds % msPerPage < msPerPage - PAUSE_MS) pages[page](field);
  };
};

/** Boxes for four letters that all fit inside the circle. */
const BOX = { width: 6, height: 10 };
const BOXES = [
  [5, 2],
  [14, 2],
  [5, 13],
  [14, 13]
];

function fourAtATime(text: string, font: number, speed: number): DrawText {
  const word = text.trim();
  if (word.length === 2 || word.length === 3) {
    const height = isPixelFont(font) ? FONT_HEIGHT : 11;
    const line = drawText(word, font, height, MATRIX_SIZE - 4);
    if (Math.hypot(line.width, line.height) <= MATRIX_SIZE)
      return (field) => drawCentred(field, line);
  }
  const groups = text.match(/.{1,4}/gsu) ?? [];
  const pages = groups.map((group) => {
    const letters = [...group].map((letter, i) => {
      const bitmap = drawText(letter, font, BOX.height, BOX.width);
      const [left, top] = BOXES[i];
      return {
        bitmap,
        left: left + Math.trunc((BOX.width - bitmap.width) / 2),
        top: top + Math.trunc((BOX.height - bitmap.height) / 2)
      };
    });
    return (field: Field) =>
      letters.forEach(({ bitmap, left, top }) => drawBitmap(field, bitmap, left, top));
  });
  return flip(pages, speed);
}

interface TextStyle extends Pick<Effect, 'id' | 'name' | 'description'> {
  layOut: (text: string, font: number, speed: number) => DrawText;
}

const defineTextEffect = ({ layOut, ...effect }: TextStyle) =>
  defineEffect({
    ...effect,
    shows: 'text',
    shared: { follow: BEAT, fade: 240 },
    params: {
      font: choice('Font', FONTS, 1),
      speed: count('Speed', 1, 10, 5),
      beat: percent('Pulse depth', 0.35, 'music')
    },
    start: ({ font, speed, beat }, { text }) => {
      if (!text.trim()) return () => {};
      const draw = layOut(text, font, speed);
      return ({ frame, drive, reacting }, field) => {
        draw(field, (frame * 1000) / FPS);
        // Letters dim between beats, but always stay readable.
        const level = reacting ? 1 - beat * 0.85 * (1 - drive) : 1;
        field.levels.forEach((lit, i) => (field.levels[i] = lit * level));
      };
    }
  });

export const TEXT = [
  defineTextEffect({
    id: 'text-big-scroll',
    name: 'Big scrolling text',
    description: 'Large letters, about one in view',
    layOut: (text, font, speed) => scroll(drawText(text, font, LARGE_LETTERS), speed)
  }),
  defineTextEffect({
    id: 'text-scroll',
    name: 'Scrolling text',
    description: 'Small letters sliding across',
    layOut: (text, font, speed) =>
      scroll(drawText(text, font, isPixelFont(font) ? FONT_HEIGHT : 8), speed)
  }),
  defineTextEffect({
    id: 'text-letters',
    name: 'Letter by letter',
    description: 'One big letter at a time',
    layOut: (text, font, speed) => {
      const letters = [...text.replace(/\s/g, '')].map((letter) =>
        drawText(letter, font, LARGE_LETTERS, MATRIX_SIZE - 6)
      );
      return flip(
        letters.map((letter) => (field) => drawCentred(field, letter)),
        speed
      );
    }
  }),
  defineTextEffect({
    id: 'text-four',
    name: 'Four at a time',
    description: 'Four letters, one in each quarter; a word of up to three on one line',
    layOut: fourAtATime
  }),
  defineRain({
    id: 'letter-rain',
    name: 'Letter rain',
    description: 'Your words fall in streams, faster and brighter with the music',
    shows: 'text',
    asLetters: true,
    followsBands: false
  })
];
