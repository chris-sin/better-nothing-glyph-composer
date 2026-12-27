import { describe, expect, it } from 'vitest';
import type { GlyphBlock, GlyphStore } from '@/lib/glyph_model';
import { findRoom, moveBlocks, resizeBlocks, splitBlocks } from '@/lib/placement';
import { getSelected } from '@/lib/blocks';
import { moveByRows } from '@/lib/rows';
import { beatStep, findSnap, getSnapPoints } from '@/lib/snap';
import { createMockGlyphBlock } from './test-utils';

const kDuration = 10_000;

const block = (zone: number, start: number, duration: number, extra: Partial<GlyphBlock> = {}) =>
  createMockGlyphBlock({
    id: `${zone}-${start}`,
    glyphId: zone,
    startTimeMilis: start,
    durationMilis: duration,
    ...extra
  });
const selected = (zone: number, start: number, duration: number) =>
  block(zone, start, duration, { isSelected: true });
const spans = (items: GlyphStore) =>
  Object.values(items).map((row) => row.map((b) => [b.startTimeMilis, b.durationMilis]));

describe('room for a new block', () => {
  const row = [block(0, 1000, 500), block(0, 2000, 500)];
  it.each([
    ['free space', 3000, { start: 3000, duration: 500 }],
    ['a gap that is too short', 1700, { start: 1700, duration: 300 }],
    ['the last moment of a gap', 1980, { start: 1500, duration: 500 }],
    ['the end of the song', 9700, { start: 9700, duration: 300 }],
    ['the very end of the song', 9990, { start: 9500, duration: 500 }],
    ['another block', 1200, undefined],
    ['after the song', 10_000, undefined]
  ])('in %s', (_, start, expected) => {
    expect(findRoom(row, kDuration, { start, duration: 500 })).toEqual(expected);
  });
});

describe('moving', () => {
  /** Moves everything down by `by` rows, in items where every zone is a row. */
  const down = (items: GlyphStore, by: number) => {
    const rows = Object.keys(items).map((zone) => ({
      from: +zone,
      to: +zone,
      name: zone,
      light: +zone,
      startsLight: true
    }));
    const zones = getSelected(items).map((selected) => selected.glyphId);
    return moveByRows(rows, zones, by);
  };
  const move = (items: GlyphStore, shift: number, rowShift = 0) =>
    spans(moveBlocks(items, kDuration, { shift, toZone: down(items, rowShift) }));

  it('stops at a neighbour, and jumps over it once there is more room behind', () => {
    const items = { 0: [selected(0, 0, 500), block(0, 1000, 500)] };
    expect(move(items, 700)).toEqual([
      [
        [500, 500],
        [1000, 500]
      ]
    ]);
    expect(move(items, 1400)).toEqual([
      [
        [1000, 500],
        [1500, 500]
      ]
    ]);
  });

  it('stays inside the song', () => {
    const items = { 0: [selected(0, 1000, 500)] };
    expect(move(items, -5000)).toEqual([[[0, 500]]]);
    expect(move(items, 50_000)).toEqual([[[9500, 500]]]);
  });

  it('keeps the distances within a selection over several rows', () => {
    const items = {
      0: [selected(0, 0, 500)],
      1: [selected(1, 200, 500), block(1, 1000, 500)]
    };
    expect(move(items, 400)).toEqual([
      [[300, 500]],
      [
        [500, 500],
        [1000, 500]
      ]
    ]);
  });

  it('goes to other rows, but not beyond the first or last', () => {
    const items = { 0: [selected(0, 0, 500)], 1: [block(1, 200, 500)], 2: [] };
    const moved = moveBlocks(items, kDuration, { shift: 0, toZone: down(items, 1) });
    expect(spans(moved)).toEqual([
      [],
      [
        [200, 500],
        [700, 500]
      ],
      []
    ]);
    expect(moved[1][1].glyphId).toBe(1);
    expect(move(items, 0, 9)).toEqual([[], [[200, 500]], [[0, 500]]]);
  });

  it('leaves everything alone when there is no room at all', () => {
    const items = { 0: [selected(0, 0, 500)], 1: [block(1, 0, 9800)] };
    expect(moveBlocks(items, kDuration, { shift: 0, toZone: down(items, 1) })).toBe(items);
  });

  it('never makes blocks overlap or leave the song', () => {
    let seed = 1;
    const random = (max: number) => (seed = (seed * 16807) % 2147483647) % max;
    for (let round = 0; round < 300; round++) {
      const items: GlyphStore = Object.fromEntries(
        [0, 1, 2].map((zone) => {
          const row: GlyphBlock[] = [];
          for (let time = random(400); time < 9000; time += random(900)) {
            const duration = 20 + random(700);
            row.push(block(zone, time, duration, { isSelected: random(4) === 0 }));
            time += duration;
          }
          return [zone, row];
        })
      );
      const count = Object.values(items).flat().length;
      const moved = moveBlocks(items, kDuration, {
        shift: random(8000) - 4000,
        toZone: down(items, random(3) - 1)
      });
      expect(Object.values(moved).flat()).toHaveLength(count);
      for (const row of Object.values(moved)) {
        row.forEach((b, i) => {
          const end = b.startTimeMilis + b.durationMilis;
          expect(b.startTimeMilis).toBeGreaterThanOrEqual(0);
          expect(end).toBeLessThanOrEqual((row[i + 1]?.startTimeMilis ?? kDuration) + 0.02);
        });
      }
    }
  });
});

describe('resizing', () => {
  const items = { 0: [block(0, 0, 500), selected(0, 1000, 500), block(0, 2000, 500)] };
  const resize = (edge: 'start' | 'end', delta: number) =>
    spans(resizeBlocks(items, kDuration, edge, delta))[0][1];

  it('moves either end, up to the neighbours and down to the shortest length', () => {
    expect(resize('end', 200)).toEqual([1000, 700]);
    expect(resize('end', 5000)).toEqual([1000, 1000]);
    expect(resize('end', -5000)).toEqual([1000, 20]);
    expect(resize('start', -200)).toEqual([800, 700]);
    expect(resize('start', -5000)).toEqual([500, 1000]);
    expect(resize('start', 5000)).toEqual([1480, 20]);
  });

  it('keeps imported light at its place in the song when the beginning is cut off', () => {
    const imported = { ...selected(0, 0, 100), effectId: 101, effectData: [1, 2, 3, 4, 5, 6] };
    const [cut] = resizeBlocks({ 0: [imported] }, kDuration, 'start', 33.332)[0];
    expect(cut.effectData).toEqual([3, 4, 5, 6]);
  });
});

it('splitting keeps the light and needs enough room on both sides', () => {
  const effectData = Array.from({ length: 60 }, (_, i) => i);
  const items = { 0: [{ ...selected(0, 0, 1000), effectId: 2, effectData }] };
  let id = 0;
  const [first, second] = splitBlocks(items, 500, () => `${id++}`)[0];
  expect([...first.effectData, ...second.effectData]).toEqual(effectData);
  expect([first.durationMilis, second.startTimeMilis]).toEqual([500, 500]);
  expect(splitBlocks(items, 990, String)[0]).toBe(items[0]);
});

describe('snapping', () => {
  const points = getSnapPoints({ 0: [block(0, 1000, 500), selected(0, 3000, 500)] }, 4000, 9000);

  it('lines up with blocks that stay, the playhead and the ends of the song', () => {
    expect([...points]).toEqual([0, 1000, 1500, 4000, 9000]);
    expect(findSnap([1030, 2030], { points, reach: 50 })).toEqual({ by: -30, at: 1000 });
    expect(findSnap([2000], { points, reach: 50 })).toBeUndefined();
  });

  it('prefers the closest of blocks and beats', () => {
    const beats = { step: 500, offset: 20 };
    expect(findSnap([1015], { points, beats, reach: 50 })).toEqual({ by: 5, at: 1020 });
  });

  it('shows finer beat lines when zoomed in', () => {
    expect([20, 60, 160].map((zoom) => beatStep(120, zoom))).toEqual([1000, 250, 125]);
  });
});
