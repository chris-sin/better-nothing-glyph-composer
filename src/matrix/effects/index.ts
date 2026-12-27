import type { AudioAnalysis } from '../lib/audio_analysis';
import type { Frame, Matrix } from '../lib/matrix';
import { type JobContext, wait } from '../lib/media';
import { ALBUM_ART } from './album_art';
import { CITY } from './city';
import { CLASSIC } from './classic';
import { type Effect, type EffectContent, startEffect } from './effect';
import { EYES } from './eyes';
import { MOTION } from './motion';
import { MUSIC } from './music';
import type { EffectParams } from './params';
import { PLAYFUL } from './playful';
import { RETRO } from './retro';
import { TEXT } from './text';

/** Every effect, in the order shown in the editor. */
export const CATEGORIES: { name: string; effects: Effect[] }[] = [
  { name: 'Music', effects: MUSIC },
  { name: 'Album art', effects: ALBUM_ART },
  { name: 'Motion', effects: MOTION },
  { name: 'Retro', effects: RETRO },
  { name: 'City', effects: CITY },
  { name: 'Playful', effects: PLAYFUL },
  { name: 'Eyes', effects: EYES },
  { name: 'Text', effects: TEXT },
  { name: 'Classic', effects: CLASSIC }
];
export const EFFECTS = CATEGORIES.flatMap(({ effects }) => effects);

const FRAMES_PER_BATCH = 200;

export async function drawAllFrames(
  effect: Effect,
  params: EffectParams,
  content: EffectContent,
  analysis: AudioAnalysis,
  matrix: Matrix,
  { signal, report }: JobContext
): Promise<Frame[]> {
  const drawNext = startEffect(effect, params, content, matrix, analysis.length);
  const frames: Frame[] = [];
  for (const [index, moment] of analysis.entries()) {
    if (index % FRAMES_PER_BATCH === 0) {
      report((index / analysis.length) * 100, 'Drawing the light');
      await wait(0, signal);
    }
    frames.push(drawNext(moment));
  }
  return frames;
}
