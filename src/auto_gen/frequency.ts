import { kMaxBrightness } from '@/lib/consts';
import { percent, toggle } from '@/lib/params';
import {
  analyzeAudio,
  splitRange,
  type AudioAnalysis,
  type FrequencyRange
} from './audio_analysis';
import {
  type AutoInput,
  defineStyle,
  frameParams,
  milis,
  milisToFrames,
  type Rows,
  strictness
} from './generate';
import { LedState, toBrightness } from './led_state';

const MID_BAND = { min: 500, max: 2000, share: 0.25 };

/** `share` is the part of the LED groups that follows each band. */
const BANDS = [
  { min: 20, max: 60, share: 0.1 },
  { min: 60, max: 250, share: 0.2 },
  { min: 250, max: 500, share: 0.15 },
  MID_BAND,
  { min: 2000, max: 4000, share: 0.15 },
  { min: 4000, max: 8000, share: 0.1 },
  { min: 8000, max: 20000, share: 0.05 }
];

type Band = FrequencyRange & { groupCount: number };

const params = {
  ...frameParams(0.85),
  hold: milis('Hold', [0, 500, 80], 'look'),
  share: percent('Lights on at once', 0.8, 'shape', [0.1, 1]),
  isFlipped: toggle('Low notes on the last lights', false)
};
type Input = AutoInput<keyof typeof params>;

/** Lights each group when its own frequency band is louder than usual. */
export const frequency = defineStyle({
  name: 'Frequency',
  hint: 'Every light follows its own pitch, from bass to treble.',
  params,
  makeRows: async (input) => {
    const bands = assignBands(input.ledGroups.length);
    const ranges = bands.flatMap((band) => splitRange(band, band.groupCount));
    return createRows(await analyzeAudio(input.audioUrl, { ranges }), input, bands);
  }
});

/** Shares the groups out over the bands; rounding leftovers go to the last band in use. */
function assignBands(groupCount: number): Band[] {
  const bands = BANDS.map(({ min, max, share }) => ({
    min,
    max,
    groupCount: Math.floor(groupCount * share)
  })).filter((band) => band.groupCount > 0);
  if (bands.length === 0) return [{ ...MID_BAND, groupCount }];

  const assigned = bands.reduce((sum, band) => sum + band.groupCount, 0);
  bands[bands.length - 1].groupCount += groupCount - assigned;
  return bands;
}

function createRows({ frames }: AudioAnalysis, input: Input, bands: Band[]): Rows {
  const { values } = input;
  const ledGroups = values.isFlipped ? input.ledGroups.toReversed() : input.ledGroups;
  const limit = strictness(values.sensitivity);
  const ledCount = ledGroups.flat().length;
  const maxActive = Math.floor(ledGroups.length * values.share);
  const quiet =
    (frames.reduce((sum, frame) => sum + frame.loudness, 0) / frames.length) * 0.6 * limit;
  const thresholds = groupThresholds(frames, bands).map((threshold) => threshold * limit);
  const leds = new LedState(ledCount, milisToFrames(values.hold), values.fade);

  return frames.map(({ loudness, energies }) => {
    if (loudness < quiet) return new Array<number>(ledCount).fill(0);

    let active = 0;
    ledGroups.forEach((group, i) => {
      if (active >= maxActive || energies[i] <= thresholds[i]) return;
      const brightness = toBrightness((energies[i] / loudness) * kMaxBrightness);
      const free = group.filter((led) => !leds.isHeld(led));
      free.forEach((led) => leds.light(led, brightness));
      active += free.length;
    });
    return leds.nextFrame();
  });
}

/** 70% of the average energy in the group's band. */
function groupThresholds(frames: AudioAnalysis['frames'], bands: Band[]) {
  let firstGroup = 0;
  return bands.flatMap(({ groupCount }) => {
    let total = 0;
    for (const { energies } of frames) {
      for (let i = firstGroup; i < firstGroup + groupCount; i++) total += energies[i];
    }
    firstGroup += groupCount;
    const threshold = (total / (frames.length * groupCount)) * 0.7;
    return new Array<number>(groupCount).fill(threshold);
  });
}
