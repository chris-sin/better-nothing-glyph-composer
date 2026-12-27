import { blockEnd, brightnessAt } from './blocks';
import { kMaxBrightness } from './consts';
import type { GlyphStore } from './glyph_model';
import { msToFrame } from './time';

/** How bright every zone is at `position` milliseconds, from 0 to 1. */
export const getZoneLevels = (items: GlyphStore, position: number): number[] =>
  Object.values(items).map((row) => {
    const block = row.find((b) => b.startTimeMilis <= position && position < blockEnd(b));
    if (!block) return 0;
    return brightnessAt(block, msToFrame(position - block.startTimeMilis)) / kMaxBrightness;
  });
