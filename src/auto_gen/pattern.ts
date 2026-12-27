import { FPS, kMaxBrightness } from '@/lib/consts';
import { BASS, BEAT } from '@/lib/audio_detection/hit_detector';
import { choice, percent, toggle } from '@/lib/params';
import { analyzeAudio, type AudioAnalysis, type AudioFrame } from './audio_analysis';
import {
  type AutoInput,
  defineStyle,
  frameParams,
  kVariation,
  milis,
  milisToFrames,
  type Rows,
  strictness
} from './generate';
import { LedState, toBrightness } from './led_state';
import { PATTERN_SHAPES, type PatternType } from './pattern_shapes';

const LOWS = { min: 20, max: 250 };
const HIGHS = { min: 2000, max: 8000 };
const HISTORY_FRAMES = 10;
const PATTERN_LENGTH = 4;

/** 120 beats per minute, for audio without any detectable beat. */
const isSteadyBeat = (index: number) => index > 0 && index % (FPS / 2) === 0;

/** How loud a frame is compared to the frames just before it; 1 means unchanged. */
type Change = { overall: number; bass: number; highs: number };
type Trigger = { intensity: number; boost: number };

const SHAPES = Object.keys(PATTERN_SHAPES) as PatternType[];
const capitalize = (word: string) => word[0].toUpperCase() + word.slice(1);

const params = {
  ...frameParams(0.9),
  hold: milis('Hold', [0, 500, 130], 'look'),
  move: choice('Moves', ['Mixed', ...SHAPES.map(capitalize)]),
  share: percent('Lights on at once', 0.6, 'shape', [0.1, 1]),
  isFlipped: toggle('Bass on the last lights', false),
  variation: { ...kVariation, needs: ['move', 0] as [string, number] }
};
type Input = AutoInput<keyof typeof params>;

/** Moves through light patterns on beats and on sudden changes in the audio. */
export const pattern = defineStyle({
  name: 'Pattern',
  hint: 'Lights take turns in moving patterns that change with the rhythm.',
  params,
  makeRows: async (input) => {
    const { sensitivity } = input.values;
    const listen = { ranges: [LOWS, HIGHS], follow: [BEAT, BASS], sensitivity };
    return createRows(await analyzeAudio(input.audioUrl, listen), input);
  }
});

function createRows({ frames }: AudioAnalysis, { values, random, ...input }: Input): Rows {
  const ledGroups = values.isFlipped ? input.ledGroups.toReversed() : input.ledGroups;
  const fixed = SHAPES[values.move - 1] as PatternType | undefined;
  const ledCount = ledGroups.flat().length;
  const maxActive = Math.floor(ledCount * values.share);
  const hasBeats = frames.filter(({ hits: [isBeat] }) => isBeat).length > 1;
  const leds = new LedState(ledCount, milisToFrames(values.hold), values.fade);
  let pattern: PatternType = fixed ?? 'wave';
  let position = 0;
  let triggerCount = 0;

  return frames.map((frame, index) => {
    if (!frame.rms) return new Array<number>(ledCount).fill(0);

    const change = measureChange(frames, index);
    const [isBeat, isBassBeat] = frame.hits;
    const trigger = findTrigger(
      change,
      [hasBeats ? isBeat : isSteadyBeat(index), isBassBeat],
      strictness(values.sensitivity)
    );
    if (trigger) {
      position = (position + Math.floor(trigger.intensity)) % PATTERN_LENGTH;
      triggerCount++;
      if (!fixed && triggerCount % (6 + Math.floor(trigger.intensity * 2)) === 0) {
        pattern = choosePattern(change, pattern, random);
      }
    }

    const brightness = toBrightness(
      Math.max(frame.rms, 0.1) * kMaxBrightness * (trigger?.boost ?? 0.8)
    );
    const groups = chooseGroups(change, position, ledGroups.length);
    let active = 0;
    for (const step of PATTERN_SHAPES[pattern](groups, brightness, trigger?.intensity ?? 0)) {
      const group = ledGroups[step.group];
      if (!step.force && leds.isHeld(group[0])) continue;
      const lit = group.slice(0, maxActive - active);
      lit.forEach((led) => leds.light(led, step.brightness));
      active += lit.length;
    }

    // Now and then light everything dimly, so that no LED stays dark for the whole song.
    if (triggerCount % 20 === 0 && change.overall < 0.8) {
      ledGroups.flat().forEach((led) => leds.light(led, Math.floor(brightness * 0.2)));
    }
    return leds.nextFrame();
  });
}

function measureChange(frames: AudioFrame[], index: number): Change {
  const recent: AudioFrame[] = [];
  for (let i = index; i >= 0 && recent.length < HISTORY_FRAMES; i--) {
    if (frames[i].rms) recent.unshift(frames[i]);
  }
  const ratio = (measure: (frame: AudioFrame) => number) => {
    const average = recent.reduce((sum, frame) => sum + measure(frame), 0) / recent.length;
    return measure(frames[index]) / Math.max(average, 0.1);
  };
  return {
    overall: ratio((frame) => frame.rms),
    bass: ratio((frame) => frame.energies[0]),
    highs: ratio((frame) => frame.energies[1])
  };
}

function findTrigger(
  { overall, bass, highs }: Change,
  [isBeat, isBassBeat]: boolean[],
  limit: number
): Trigger | undefined {
  if (isBassBeat) {
    return { intensity: Math.min(bass * 2, 3), boost: 1.5 + (bass - 1) * 0.5 };
  }
  if (isBeat) {
    return { intensity: Math.min(overall * 1.5, 2.5), boost: 1.2 + (overall - 1) * 0.3 };
  }
  const exceeds = (value: number, normal: number) => value - 1 > (normal - 1) * limit;
  if (exceeds(overall, 1.3) || exceeds(bass, 1.5) || exceeds(highs, 1.4)) {
    const intensity = Math.min(Math.max(overall, bass, highs), 2);
    return { intensity, boost: 1 + intensity * 0.5 };
  }
}

const isBalanced = ({ overall, bass, highs }: Change) =>
  overall > 1.2 && Math.abs(bass - highs) < 0.3;

function choosePattern(change: Change, current: PatternType, random: () => number): PatternType {
  let options = SHAPES.filter((pattern) => pattern !== current);
  if (change.bass > 1.5) options = ['bounce', 'pulse'];
  else if (change.highs > 1.4) options = ['chase', 'ripple'];
  else if (isBalanced(change)) options = ['wave', 'spiral'];
  return options[Math.floor(random() * options.length)];
}

/** Bass lights the first third of the groups, highs the last third, balanced sound the middle. */
function chooseGroups(change: Change, position: number, groupCount: number): number[] {
  const third = Math.floor(groupCount / 3);
  const chosen = new Set<number>();
  const add = (from: number, to: number) => {
    for (let i = from; i < to; i++) chosen.add(i);
  };
  if (change.bass > 1.3) add(0, third);
  if (change.highs > 1.3) add(groupCount - third, groupCount);
  if (isBalanced(change)) add(third, Math.floor((groupCount * 2) / 3));
  return chosen.size > 0 ? [...chosen] : [position % groupCount];
}
