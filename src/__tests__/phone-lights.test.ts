import { describe, expect, it } from 'vitest';
import { kDrawings } from '@/components/phone/drawings';
import { type Light, segmentedArc, segmentedBar } from '@/components/phone/shapes';
import { createBlock } from '@/lib/blocks';
import { kMaxBrightness } from '@/lib/consts';
import { getDevice, getLedGroups } from '@/lib/devices';
import { getZoneLevels } from '@/lib/zone_levels';

const phones = Object.keys(kDrawings) as (keyof typeof kDrawings)[];

it.each(phones)('%s: the drawing has every zone once, grouped like the real lights', (id) => {
  const sizes = kDrawings[id].lights.map((light) => light.zones.length);
  expect(sizes.reduce((sum, size) => sum + size)).toBe(getDevice(id).zoneCount);
  // The ring of Phone (1) is one light to the generators, but its four parts are drawn separately.
  if (id !== 'NP1_15') expect(sizes).toEqual(getLedGroups(id).map((group) => group.length));
});

it.each(phones)('%s: no two zones are drawn in the same place', (id) => {
  const paths = kDrawings[id].lights.flatMap((light) => light.zones.map((zone) => zone.d));
  expect(new Set(paths).size).toBe(paths.length);
  expect(paths.join()).not.toMatch(/NaN|undefined/);
});

it('levels follow the block at the position and are 0 outside it', () => {
  const block = createBlock({
    glyphId: 1,
    startTimeMilis: 100,
    durationMilis: 500,
    startingBrightness: kMaxBrightness / 2
  });
  const items = { 0: [], 1: [block] };
  expect(getZoneLevels(items, 99)).toEqual([0, 0]);
  expect(getZoneLevels(items, 100)[1]).toBeCloseTo(0.5, 2);
  expect(getZoneLevels(items, 600)).toEqual([0, 0]);
});

describe('zones of a light are equally long, round ends included', () => {
  /** Without the first and the last, which go on past the end of the light. */
  const cutsOf = (light: Light) =>
    light.zones.slice(1).map(({ d }) => d.split(' ').slice(1, 4).map(Number));

  it('on a bar', () => {
    // 10.2 wide, so the round ends make it reach from 105.1 to 14.9.
    const cuts = cutsOf(segmentedBar(8, 50, 100, 20)).map(([, y]) => y);
    const length = (105.1 - 14.9) / 8;
    // Zones overlap by a tenth.
    cuts.forEach((y, i) => expect(y).toBeCloseTo(105.1 - length * (i + 0.9), 1));
  });

  it.each([
    [-162, -118],
    [-39, -99]
  ])('on an arc from %i° to %i°', (start, end) => {
    const cuts = cutsOf(segmentedArc(24, [0, 0, 1000], start, end, 100)).map(
      ([x, y]) => (Math.atan2(y, x) * 180) / Math.PI
    );
    const roundEnd = ((50 / 1000) * 180) / Math.PI;
    const direction = Math.sign(end - start);
    const length = (Math.abs(end - start) + 2 * roundEnd) / 24;
    cuts.forEach((angle, i) =>
      expect(angle).toBeCloseTo(start + direction * (length * (i + 0.9) - roundEnd), 1)
    );
  });

  it.each(phones)('%s has an outline for each', (id) => {
    for (const { zones, outline } of kDrawings[id].lights) {
      expect(outline !== undefined).toBe(zones.length > 1);
      expect(outline ?? '').not.toMatch(/NaN|undefined/);
    }
  });
});
