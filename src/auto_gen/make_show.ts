import { cropBlocks, sortBlocks, fitToAudio } from '@/lib/blocks';
import { framesToBlocks } from '@/lib/csv';
import type { GlyphStore } from '@/lib/glyph_model';
import { type AutoInput, type AutoStyle, finishRows } from './generate';

type Options = Omit<AutoInput, 'random'> & {
  style: AutoStyle;
  /** The blocks there are now. Those on other lights or at other times stay. */
  items: GlyphStore;
  /** Part of the song to fill, in milliseconds. */
  span: [from: number, to: number];
};

/** Repeatable, so that changing a setting changes nothing else. */
function createRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

async function run(style: AutoStyle, input: AutoInput): Promise<GlyphStore> {
  if ('makeBlocks' in style) return style.makeBlocks(input);
  const rows = finishRows(await style.makeRows(input), input.values);
  return rows.length > 0 ? framesToBlocks(rows) : {};
}

/**
 * Makes a light show for some of the lights and returns all blocks, old and new. Returns undefined
 * if there is nothing to light up. Throws if the audio can't be read.
 */
export async function makeShow(options: Options): Promise<GlyphStore | undefined> {
  const { style, items, span, ledGroups, audioDuration, values } = options;
  const zones = ledGroups.flat();
  const localGroups = ledGroups.map((group) => group.map((zone) => zones.indexOf(zone)));
  const random = createRandom(values.variation ?? 1);
  const made = await run(style, { ...options, ledGroups: localGroups, random });
  const added = cropBlocks(fitToAudio(made, audioDuration, values.offset), ...span);
  if (!Object.values(added).some((row) => row.length > 0)) return;

  const before = cropBlocks(items, 0, span[0]);
  const after = cropBlocks(items, span[1], Infinity);
  const result = { ...items };
  zones.forEach((zone, i) => {
    const own = (added[i] ?? []).map((block) => ({ ...block, glyphId: zone }));
    result[zone] = [...before[zone], ...own, ...after[zone]];
  });
  return sortBlocks(result);
}
