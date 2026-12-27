import { FOLLOW_OPTIONS } from '@/lib/audio_detection/hit_detector';
import { createBlock, kMinBlockDuration } from '@/lib/blocks';
import { kMaxBrightness, kTimeStepMilis } from '@/lib/consts';
import { kEffectNames } from '@/lib/effects';
import type { GlyphStore } from '@/lib/glyph_model';
import { choice, count, percent, toggle } from '@/lib/params';
import { analyzeAudio, type AudioFrame } from './audio_analysis';
import {
  type AutoInput,
  defineStyle,
  kBrightness,
  kOffset,
  kSensitivity,
  kVariation,
  milis
} from './generate';

const FADE_OUT = 3;
/** The loudest moment of a hit comes this many frames after its start at the latest. */
const HIT_FRAMES = 4;
/** Parts of a beat that hits can line up with. The first choice is off. */
const GRID = [0, 1, 1 / 2, 1 / 4];
const [TOGETHER, IN_TURN, BACK_AND_FORTH, RANDOM] = [0, 1, 2, 3];

const params = {
  follow: choice(
    'Follow',
    FOLLOW_OPTIONS.map(({ label }) => label),
    0,
    'music'
  ),
  sensitivity: kSensitivity,
  every: choice('Use', ['Every hit', 'Every 2nd', 'Every 3rd', 'Every 4th'], 0, 'music'),
  grid: choice('Line up with', ['The sound', 'The beat', '½ beat', '¼ beat'], 0, 'music'),
  offset: kOffset,
  order: choice('Lights', ['Together', 'In turn', 'Back and forth', 'Random'], IN_TURN),
  atOnce: { ...count('Lights at once', 1, 12, 2), needs: 'order' },
  variation: { ...kVariation, needs: ['order', RANDOM] as [string, number] },
  effect: choice('Effect', Object.values(kEffectNames), FADE_OUT, 'look'),
  fills: toggle('Hold until the next hit', false, 'look'),
  length: { ...milis('Length', [50, 2000, 300], 'look'), needs: ['fills', 0] as [string, number] },
  brightness: kBrightness,
  accent: percent('Dim the softer hits', 0.4, 'look')
};
type Input = AutoInput<keyof typeof params>;

/** Loudness is from 0 to 1, compared to the loudest hit. */
type Hit = { time: number; loudness: number };

/** Adds blocks with an effect, as if by hand, so they are as easy to edit. */
export const rhythm = defineStyle({
  name: 'Rhythm',
  hint: 'A block for every drum or note, on time and easy to edit.',
  params,
  makeBlocks: async (input) => {
    const { follow, sensitivity } = input.values;
    const { frames } = await analyzeAudio(input.audioUrl, { follow: [follow], sensitivity });
    return placeBlocks(findHits(frames, input), input);
  }
});

function findHits(frames: AudioFrame[], { values, beat }: Input): Hit[] {
  const step = (60_000 / beat.bpm) * GRID[values.grid];
  const toGrid = (time: number) =>
    step > 0 ? Math.round((time - beat.offset) / step) * step + beat.offset : time;

  const hits = frames
    .flatMap(({ hits }, i) => (hits[0] ? [i] : []))
    .filter((_, i) => i % (values.every + 1) === 0)
    .map((frame) => ({
      time: Math.max(0, toGrid(frame * kTimeStepMilis)),
      loudness: Math.max(...frames.slice(frame, frame + HIT_FRAMES).map(({ rms }) => rms))
    }));
  const loudest = Math.max(...hits.map(({ loudness }) => loudness));
  return hits
    .filter(({ time }, i) => time !== hits[i - 1]?.time)
    .map((hit) => ({ ...hit, loudness: hit.loudness / loudest }));
}

/** Returns a function that picks the lights for hit number `turn`. */
function createPicker(lightCount: number, { values, random }: Input) {
  const lights = Array.from({ length: lightCount }, (_, i) => i);
  const atOnce = Math.min(values.atOnce, lightCount);
  const from = (first: number) =>
    lights.slice(0, atOnce).map((light) => (first + light) % lightCount);
  let previous: number[] = [];

  return (turn: number): number[] => {
    switch (values.order) {
      case TOGETHER:
        return lights;
      case IN_TURN:
        return from(turn * atOnce);
      case BACK_AND_FORTH: {
        const last = lightCount - atOnce;
        const position = turn % Math.max(1, 2 * last);
        return from(position <= last ? position : 2 * last - position);
      }
      default: {
        // Lights that were just on come last, so that the light keeps moving.
        const rank = lights.map((light) => random() + Number(previous.includes(light)));
        previous = lights.toSorted((a, b) => rank[a] - rank[b]).slice(0, atOnce);
        return previous;
      }
    }
  };
}

function placeBlocks(hits: Hit[], input: Input): GlyphStore {
  const { ledGroups, values, audioDuration } = input;
  const pick = createPicker(ledGroups.length, input);
  const hitsOfLight: number[][] = ledGroups.map(() => []);
  hits.forEach((_, i) => pick(i).forEach((light) => hitsOfLight[light].push(i)));

  const items: GlyphStore = Object.fromEntries(ledGroups.flat().map((zone) => [zone, []]));
  hitsOfLight.forEach((own, light) =>
    own.forEach((hit, i) => {
      const { time, loudness } = hits[hit];
      const wanted = values.fills ? (hits[hit + 1]?.time ?? audioDuration) : time + values.length;
      const end = Math.min(wanted, hits[own[i + 1]]?.time ?? Infinity, audioDuration);
      if (end - time < kMinBlockDuration) return;
      const dimmed = 1 - values.accent * (1 - loudness);
      for (const glyphId of ledGroups[light]) {
        items[glyphId].push(
          createBlock({
            glyphId,
            startTimeMilis: time,
            durationMilis: end - time,
            startingBrightness: Math.round(kMaxBrightness * values.brightness * dimmed),
            effectId: values.effect
          })
        );
      }
    })
  );
  return items;
}
