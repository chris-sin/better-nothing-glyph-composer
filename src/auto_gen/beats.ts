import { FPS, kMaxBrightness } from '@/lib/consts';
import { percent, range } from '@/lib/params';
import { analyzeAudio, splitRange, type AudioAnalysis } from './audio_analysis';
import { type AutoInput, defineStyle, frameParams, kVariation, type Rows } from './generate';
import { toBrightness } from './led_state';

const LOWS = { min: 60, max: 250 };
const MIDS = { min: 250, max: 2000 };
const HIGHS = { min: 2000, max: 20000 };
const SWEEP_FRAMES_PER_LED = 10;

const beatParams = (fade: number) => ({
  ...frameParams(fade),
  sweep: percent('Sweep in the loudest parts', 0.1, 'shape', [0, 0.5]),
  shuffle: range('Shuffle lights every', 0.1, 4, 0.5, {
    step: 0.1,
    format: (value) => `${value.toFixed(1)} s`
  }),
  variation: kVariation
});
type Input = AutoInput<keyof ReturnType<typeof beatParams>>;

/** Lights random groups by frequency, and sweeps across the LEDs on the loudest beats. */
async function makeRows(input: Input): Promise<Rows> {
  const { audioUrl, ledGroups, values } = input;
  const lows = Math.floor(ledGroups.length * 0.3);
  const mids = Math.floor(ledGroups.length * 0.4);
  const ranges = [
    ...splitRange(LOWS, lows),
    ...splitRange(MIDS, mids),
    ...splitRange(HIGHS, ledGroups.length - lows - mids)
  ];
  return smoothRows(createRows(await analyzeAudio(audioUrl, { ranges }), input), values.fade);
}

export const beats = defineStyle({
  name: 'Beats',
  hint: 'Bright flashes that jump between the lights as the music gets louder.',
  params: beatParams(0),
  makeRows
});

export const smooth = defineStyle({
  name: 'Smooth',
  hint: 'Like Beats, but the lights swell and fade.',
  params: beatParams(0.9),
  makeRows
});

function createRows({ frames }: AudioAnalysis, { ledGroups, values, random }: Input): Rows {
  const ledCount = ledGroups.flat().length;
  const loudnesses = frames.map((frame) => frame.loudness).sort((a, b) => a - b);
  const heavyBeat = loudnesses[Math.floor(loudnesses.length * (1 - values.sweep))];
  const quiet = (1 - values.sensitivity) * loudnesses[loudnesses.length - 1];
  const reshuffleInterval = Math.round(values.shuffle * FPS);
  const shuffle = () => [...ledGroups].sort(() => random() - 0.5);

  let shuffledGroups = shuffle();
  return frames.map(({ loudness, energies }, frame) => {
    const row: number[] = new Array(ledCount).fill(0);
    if (loudness > heavyBeat) {
      row[sweepPosition(frame, ledCount)] = kMaxBrightness;
    } else if (loudness >= quiet) {
      energies.forEach((energy, i) => {
        if (energy <= 0) return;
        const brightness = toBrightness((energy / loudness) * kMaxBrightness);
        shuffledGroups[i].forEach((led) => (row[led] = brightness));
      });
    }
    // Gives every LED a turn at every frequency.
    if (frame % reshuffleInterval === 0) shuffledGroups = shuffle();
    return row;
  });
}

function sweepPosition(frame: number, ledCount: number) {
  const step = Math.floor(frame / SWEEP_FRAMES_PER_LED);
  const led = step % ledCount;
  return step % 2 === 0 ? led : ledCount - led - 1;
}

function smoothRows(rows: Rows, smoothing: number): Rows {
  let current: number[] = rows[0]?.map(() => 0) ?? [];
  return rows.map((row) => {
    current = row.map((target, led) =>
      toBrightness(current[led] * smoothing + target * (1 - smoothing))
    );
    return current;
  });
}
