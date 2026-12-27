import { clamp, easeOut, hash01, TAU, wrap } from '../draw/math';
import { FPS, type Matrix, type Pixel } from '../lib/matrix';

export interface TransitionSettings {
  /** Index into `TRANSITIONS`; 0 is none. */
  intro: number;
  /** Seconds. */
  introTime: number;
  outro: number;
  outroTime: number;
}

/** One step of a transition. */
interface Step {
  size: number;
  center: number;
  radius: number;
  /** How much of the picture has arrived, 0-1. */
  shown: number;
  entering: boolean;
  /** The picture itself, 0 outside the matrix. */
  read: (col: number, row: number) => number;
  /** 0-1 for a pixel that appears at `turn` (0 = first, 1 = last), with a soft edge. */
  reveal: (turn: number) => number;
}

interface Transition {
  name: string;
  level: (pixel: Pixel, step: Step) => number;
}

/** Brightness of the lines and sparks that a transition adds. */
const FRONT = 0.9;
const EDGE = 0.2;

/** Leaves the picture where it is and only changes how bright each pixel is. */
const showing =
  (share: (pixel: Pixel, step: Step) => number): Transition['level'] =>
  (pixel, step) =>
    step.read(pixel.col, pixel.row) * share(pixel, step);

/** Moves the picture, which fades meanwhile so that it never lands all at once. */
const moving =
  (from: (pixel: Pixel, step: Step) => [col: number, row: number]): Transition['level'] =>
  (pixel, step) =>
    step.read(...from(pixel, step)) * step.shown;

const outwards = ({ distance }: Pixel, { radius }: Step) => distance / radius;
/** The same direction coming and going, instead of going back the way it came. */
const onwards = (turn: number, entering: boolean) => (entering ? turn : 1 - turn);

const blink = (shown: number) =>
  shown < 0.5 ? clamp(Math.min(shown / 0.19, (0.5 - shown) / 0.15)) : clamp((shown - 0.6) / 0.19);

function bounce(progress: number): number {
  const [strength, part] = [7.5625, 2.75];
  if (progress < 1 / part) return strength * progress ** 2;
  if (progress < 2 / part) return strength * (progress - 1.5 / part) ** 2 + 0.75;
  if (progress < 2.5 / part) return strength * (progress - 2.25 / part) ** 2 + 0.9375;
  return strength * (progress - 2.625 / part) ** 2 + 0.984375;
}

/** How a light can come on and go off. From Glyphiq, like the effects. */
export const TRANSITIONS: Transition[] = [
  { name: 'None', level: showing(() => 1) },
  { name: 'Fade', level: showing((_, { shown }) => shown) },
  { name: 'Blink', level: showing((_, { shown }) => blink(shown)) },
  {
    name: 'Flicker',
    level: showing(({ col, row }, { shown }) => {
      const progress = (shown - hash01(col, row, 0x3141) * 0.7) / 0.3;
      return progress > 0 && (progress < 0.3 || progress >= 0.5) ? 1 : 0;
    })
  },
  {
    name: 'Sparkle',
    level: ({ col, row }, { shown, read }) => {
      const lead = shown - hash01(col, row, 0x2718) * (1 - EDGE);
      const isSpark = lead > 0 && lead < 0.1 && hash01(row, col, 0x1618) > 0.55;
      return Math.max(read(col, row), isSpark ? FRONT : 0) * clamp(lead / EDGE);
    }
  },
  { name: 'Iris', level: showing((pixel, step) => step.reveal(outwards(pixel, step))) },
  {
    name: 'Ripple',
    level: (pixel, step) => {
      const { shown, entering, read, reveal } = step;
      const turn = onwards(outwards(pixel, step), entering);
      const front = shown * (1 + EDGE) - EDGE / 2;
      const isRing = shown > 0 && shown < 1 && Math.abs(turn - front) < 0.07;
      const picture = read(pixel.col, pixel.row);
      return isRing ? Math.max(picture, FRONT * clamp(shown / EDGE)) : picture * reveal(turn);
    }
  },
  {
    name: 'Wipe',
    level: showing(({ row }, { size, entering, reveal }) =>
      reveal(onwards(row / (size - 1), entering))
    )
  },
  {
    name: 'Split',
    level: showing(({ col }, { center, radius, reveal }) => reveal(Math.abs(col - center) / radius))
  },
  { name: 'Bars', level: showing(({ row }, { reveal }) => reveal(hash01(row, 7, 0x0b1a))) },
  {
    name: 'Clock',
    level: showing(({ angle }, { entering, reveal }) =>
      reveal(onwards(wrap(angle + TAU / 4) / TAU, entering))
    )
  },
  {
    name: 'Pop',
    level: moving(({ col, row }, { center, shown }) => {
      const scale = Math.max(easeOut(shown), 0.05);
      return [center + (col - center) / scale, center + (row - center) / scale];
    })
  },
  {
    name: 'Drop',
    level: moving(({ col, row }, { size, shown, entering }) => {
      const away = entering ? bounce(shown) - 1 : (1 - shown) ** 2;
      return [col, row - away * size];
    })
  },
  {
    name: 'Slide',
    level: moving(({ col, row }, { size, shown, entering }) => {
      const away = entering ? easeOut(shown) - 1 : (1 - shown) ** 2;
      return [col - away * size, row];
    })
  },
  {
    name: 'TV',
    level: ({ col, row }, { center, radius, shown, read }) => {
      const open = easeOut((shown - 0.35) / 0.65);
      const [fromCentre, fromLine] = [Math.abs(col - center), Math.abs(row - center)];
      if (open <= 0.04) return fromLine === 0 && fromCentre <= (shown / 0.35) * radius ? FRONT : 0;
      if (fromLine > open * radius + 0.5) return 0;
      return read(col, center + (row - center) / open) * shown;
    }
  },
  {
    name: 'Glitch',
    level: ({ col, row }, { size, shown, read, reveal }) => {
      const step = Math.floor(shown * 12);
      const shift = (hash01(row, step, 0x6e1) * 2 - 1) * (1 - shown) * size * 0.28;
      return read(col - shift, row) * reveal(hash01(row, step, 0x9e2) * 0.75) * shown;
    }
  },
  {
    name: 'Melt',
    level: moving(({ col, row }, { size, shown, entering }) => {
      const left = (1 - clamp((shown - hash01(col, 3, 0x7a1) * 0.5) / 0.5)) ** 2;
      return [col, row - left * size * (entering ? -1 : 1)];
    })
  }
];

/** Lets the light come on during the first frames and go off during the last ones. */
export function createTransitions(
  settings: TransitionSettings,
  frameCount: number,
  { size, center, pixels }: Matrix
) {
  const { intro, introTime, outro, outroTime } = settings;
  const picture = new Float32Array(pixels.length);
  const read = (col: number, row: number) => {
    const [x, y] = [Math.round(col), Math.round(row)];
    return x >= 0 && x < size && y >= 0 && y < size ? picture[y * size + x] : 0;
  };

  const apply = (levels: Float32Array, transition: number, shown: number, entering: boolean) => {
    if (transition === 0 || shown >= 1) return;
    if (shown <= 0) {
      levels.fill(0);
      return;
    }
    picture.set(levels);
    const reveal = (turn: number) => clamp((shown * (1 + EDGE) - turn) / EDGE);
    const step: Step = { size, center, radius: size / 2, shown, entering, read, reveal };
    pixels.forEach((pixel, i) => (levels[i] = TRANSITIONS[transition].level(pixel, step)));
  };

  return (levels: Float32Array, frame: number): void => {
    apply(levels, intro, frame / (introTime * FPS), true);
    apply(levels, outro, (frameCount - 1 - frame) / (outroTime * FPS), false);
  };
}
