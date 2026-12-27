import type { Field } from '../../draw/field';
import { drawText, FONTS, isPixelFont, type TextBitmap } from '../../draw/text_bitmap';
import { FONT_HEIGHT } from '../../draw/pixel_font';
import { FPS } from '../../lib/matrix';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import { defineEffect, type Effect } from '../effect';
import { choice, count, percent } from '../params';
import { defineRain } from '../rain_effect';

interface Layout {
  /** Heights of the letters. */
  large: number;
  line: number;
  small: number;
  /** Boxes for four letters that all fit inside the circle. */
  box: { width: number; height: number };
  boxes: [left: number, top: number][];
}

const kLarge: Layout = {
  large: 15,
  line: 11,
  small: 8,
  box: { width: 6, height: 10 },
  boxes: [
    [5, 2],
    [14, 2],
    [5, 13],
    [14, 13]
  ]
};
const kSmall: Layout = {
  large: 10,
  line: 7,
  small: 7,
  box: { width: 4, height: 5 },
  boxes: [
    [2, 1],
    [7, 1],
    [2, 7],
    [7, 7]
  ]
};
const layoutFor = (size: number) => (size < 20 ? kSmall : kLarge);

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
    Math.trunc((field.size - bitmap.width) / 2),
    Math.trunc((field.size - bitmap.height) / 2)
  );

type DrawText = (field: Field, milliseconds: number) => void;

/** Moves the text from right to left, 7 to 42 pixels per second. */
const scroll = (bitmap: TextBitmap, speed: number): DrawText => {
  const msPerPixel = 150 - (speed - 1) * 14;
  return (field, milliseconds) => {
    const moved = Math.floor(milliseconds / msPerPixel) % (field.size + bitmap.width);
    drawBitmap(field, bitmap, field.size - moved, Math.trunc((field.size - bitmap.height) / 2));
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

function fourAtATime(text: string, font: number, speed: number, size: number): DrawText {
  const { line: lineHeight, box, boxes } = layoutFor(size);
  // The other typefaces can't be read this small.
  const letterFont = box.height > FONT_HEIGHT ? font : 0;
  const word = text.trim();
  if (word.length === 2 || word.length === 3) {
    const height = isPixelFont(font) ? FONT_HEIGHT : lineHeight;
    const line = drawText(word, font, height, size - 4);
    if (Math.hypot(line.width, line.height) <= size) return (field) => drawCentred(field, line);
  }
  const groups = text.match(/.{1,4}/gsu) ?? [];
  const pages = groups.map((group) => {
    const letters = [...group].map((letter, i) => {
      const bitmap = drawText(letter, letterFont, box.height, box.width);
      const [left, top] = boxes[i];
      return {
        bitmap,
        left: left + Math.trunc((box.width - bitmap.width) / 2),
        top: top + Math.trunc((box.height - bitmap.height) / 2)
      };
    });
    return (field: Field) =>
      letters.forEach(({ bitmap, left, top }) => drawBitmap(field, bitmap, left, top));
  });
  return flip(pages, speed);
}

interface TextStyle extends Pick<Effect, 'id' | 'name' | 'description'> {
  layOut: (text: string, font: number, speed: number, size: number) => DrawText;
}

const defineTextEffect = ({ layOut, ...effect }: TextStyle) =>
  defineEffect({
    ...effect,
    shows: 'text',
    fitsAnySize: true,
    shared: { follow: BEAT, fade: 240 },
    params: {
      font: choice('Font', FONTS, 1),
      speed: count('Speed', 1, 10, 5),
      beat: percent('Pulse depth', 0.35, 'music')
    },
    start: ({ font, speed, beat }, { text }, size) => {
      if (!text.trim()) return () => {};
      const draw = layOut(text, font, speed, size);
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
    layOut: (text, font, speed, size) => scroll(drawText(text, font, layoutFor(size).large), speed)
  }),
  defineTextEffect({
    id: 'text-scroll',
    name: 'Scrolling text',
    description: 'Small letters sliding across',
    layOut: (text, font, speed, size) =>
      scroll(drawText(text, font, isPixelFont(font) ? FONT_HEIGHT : layoutFor(size).small), speed)
  }),
  defineTextEffect({
    id: 'text-letters',
    name: 'Letter by letter',
    description: 'One big letter at a time',
    layOut: (text, font, speed, size) => {
      const letters = [...text.replace(/\s/g, '')].map((letter) =>
        drawText(letter, font, layoutFor(size).large, layoutFor(size).large + 4)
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
