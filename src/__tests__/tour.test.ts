import { describe, expect, it } from 'vitest';
import { makeDemoBlocks } from '@/components/tour/demo';
import { getRing, placeCard } from '@/components/tour/place_card';
import { findPlacementError } from '@/lib/blocks';

const screen = { width: 1000, height: 800 };
const card = { width: 300, height: 200 };
const box = (left: number, top: number, width: number, height: number) => ({
  left,
  top,
  width,
  height
});

describe('the card of the tour', () => {
  it.each([
    ['in the middle without a target', null, { left: 350, top: 300 }],
    ['below', box(400, 0, 200, 50), { left: 350, top: 66 }],
    ['above', box(0, 500, 1000, 300), { left: 350, top: 284 }],
    ['to the left', box(700, 0, 300, 800), { left: 384, top: 300 }],
    ['to the right', box(0, 0, 300, 800), { left: 316, top: 300 }],
    [
      'at the bottom of a target that fills the screen',
      box(0, 0, 1000, 800),
      { left: 350, top: 588 }
    ],
    ['inside the screen next to a corner', box(950, 0, 50, 50), { left: 688, top: 66 }]
  ])('goes %s', (_, ring, expected) => {
    expect(placeCard(ring, card, screen)).toEqual(expected);
  });

  it('keeps the ring on the screen', () => {
    expect(getRing(box(100, 100, 50, 50), screen)).toEqual(box(94, 94, 62, 62));
    expect(getRing(box(-20, 700, 2000, 500), screen)).toEqual(box(4, 694, 992, 102));
  });
});

it('the demo has valid blocks for every light of Phone (2)', () => {
  const empty = Object.fromEntries(Array.from({ length: 33 }, (_, zone) => [zone, []]));
  const show = makeDemoBlocks(empty);
  for (const row of Object.values(show)) {
    expect(row.length).toBeGreaterThan(0);
    for (const block of row) {
      const others = row.filter((other) => other !== block);
      expect(findPlacementError(block, others, 8000)).toBeFalsy();
    }
  }
});
