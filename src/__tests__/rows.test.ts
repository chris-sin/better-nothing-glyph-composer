import { beforeEach, describe, expect, it } from 'vitest';
import { blockEnd } from '@/lib/blocks';
import { getDevice } from '@/lib/devices';
import { getLongLights, getRowBlocks, getRows, mergeMembers, moveByRows } from '@/lib/rows';
import { resetProject, setAudioDuration, switchPhone, undo, useAppStore } from '@/store';
import { getCurrentRows } from '@/store/rows';

const store = useAppStore.getState;
/** The ring at the top right of Phone (2): 4.1 to 4.16. */
const [RING, RING_END] = [3, 18];
const mainRow = () => getCurrentRows().find((row) => row.from === RING)!;
const shown = () => getRowBlocks(store().items, mainRow());
const ringBlocks = () =>
  Object.values(store().items)
    .slice(RING, RING_END + 1)
    .flat();
const collapse = () => store().setCollapsedLights([RING]);

beforeEach(() => {
  useAppStore.setState(useAppStore.getInitialState());
  resetProject('NP2');
  setAudioDuration(10_000);
});

describe('rows', () => {
  it('has one per zone, or one for a whole light', () => {
    expect(getLongLights('NP2')).toEqual([3, 25]);
    expect(getLongLights('NP1')).toEqual([]);
    expect(getRows('NP2', [])).toHaveLength(33);
    const rows = getRows('NP2', [3, 25]);
    expect(rows.map((row) => row.name).join(' ')).toBe('1 2 3 4 5 6 7 8 9 10 11');
    expect(rows[3]).toEqual({ from: 3, to: 18, name: '4', light: 3, startsLight: true });
  });

  it.each([
    ['NP1_15', '1 2 3.1 3.2 3.3 3.4 4.1 4.2 4.3 4.4 4.5 4.6 4.7 4.8 5'],
    ['NP2a', [...Array.from({ length: 24 }, (_, i) => `1.${i + 1}`), '2', '3'].join(' ')]
  ] as const)('are in ascending order on %s, each showing its own zone', (id, names) => {
    const rows = getRows(id, []);
    expect(rows.map((row) => row.name).join(' ')).toBe(names);
    for (const row of rows) expect(getDevice(id).zoneIds[row.from]).toBe(row.name);
  });

  it('stays collapsed for another song, but not for another phone', () => {
    collapse();
    resetProject();
    expect(store().collapsedLights).toEqual([RING]);
    switchPhone('NP1');
    expect(store().collapsedLights).toEqual([]);
  });
});

describe('main rows', () => {
  it('collapsing and expanding leaves all blocks as they are', () => {
    store().addBlock(5, 1000);
    store().fillZones(RING, RING_END, 3000);
    store().selectAll(false);
    const before = store().items;
    collapse();
    store().toggleLight(RING);
    expect(store().items).toEqual(before);
  });

  it('show a block that is the same on every segment as one', () => {
    collapse();
    store().fillZones(RING, RING_END, 1000);
    expect(ringBlocks()).toHaveLength(16);
    expect(shown()).toHaveLength(1);
    expect(shown()[0].isWhole).toBe(true);
    const merged = mergeMembers(shown()[0], mainRow());
    expect(merged.effectData).toEqual(ringBlocks()[0].effectData);
    expect(merged.isSelected).toBe(true);
  });

  it('move, resize and delete all segments together, in one undo step', () => {
    collapse();
    store().fillZones(RING, RING_END, 1000);
    store().moveSelected(500);
    store().resizeSelected('end', 250);
    expect(shown()).toMatchObject([{ start: 1500, end: 2250, isWhole: true }]);
    undo();
    expect(shown()).toMatchObject([{ start: 1500, end: 2000, isWhole: true }]);
    store().removeSelected();
    expect(ringBlocks()).toEqual([]);
  });

  it('show segments that differ as one dim block, however they overlap', () => {
    for (const [zone, start] of [
      [3, 1000],
      [4, 1300],
      [5, 1600],
      [6, 5000]
    ]) {
      store().addBlock(zone, start);
    }
    collapse();
    expect(shown()).toMatchObject([
      { start: 1000, end: 2100, isWhole: false },
      { start: 5000, end: 5500, isWhole: false }
    ]);
    const merged = mergeMembers(shown()[0], mainRow());
    expect(blockEnd(merged)).toBe(2100);
    expect(merged.glyphId).toBe(RING);
    expect(Math.max(...merged.effectData)).toBeCloseTo((2 * 4095) / 16);
  });

  it('stop being whole when one segment changes', () => {
    store().fillZones(RING, RING_END, 1000);
    store().selectIds(new Set([store().items[7][0].id]));
    store().resizeSelected('end', 100);
    collapse();
    expect(shown()).toMatchObject([{ start: 1000, end: 1600, isWhole: false }]);
  });

  it('keep the dragged block’s id when it passes over another', () => {
    store().addBlock(3, 1000);
    store().addBlock(4, 3000);
    collapse();
    for (const block of ringBlocks()) {
      store().selectAll(false);
      store().setSelected(block, true);
      const other = ringBlocks().find(({ id }) => id !== block.id)!;
      store().moveSelected(other.startTimeMilis - block.startTimeMilis);
      expect(shown()).toHaveLength(1);
      expect(shown()[0].id).toBe(block.id);
      undo();
    }
  });

  it('are not left half selected by collapsing', () => {
    store().addBlock(0, 1000);
    store().selectAll();
    store().setSelected([], false, true);
    store().fillZones(RING, RING_END, 1000);
    store().selectIds(new Set([store().items[0][0].id, store().items[4][0].id]));
    collapse();
    expect(ringBlocks().some((block) => block.isSelected)).toBe(false);
    expect(store().items[0][0].isSelected).toBe(true);
  });
});

describe('moving to other rows', () => {
  const move = (names: string[], rowShift: number, collapsed = [RING]) => {
    const { zoneIds } = getDevice('NP2');
    const zones = names.map((name) => zoneIds.indexOf(name));
    const toZone = moveByRows(getRows('NP2', collapsed), zones, rowShift);
    return zones.map((zone) => zoneIds[toZone(zone)]);
  };

  it.each([
    ['between single rows', ['1'], 2, ['3']],
    ['over a main row', ['3'], 2, ['5']],
    ['back over it', ['5'], -2, ['3']],
    ['into a main row', ['3'], 1, ['3']],
    ['out of a main row', ['4.1', '4.2'], 1, ['4.1', '4.2']],
    ['up to the last row', ['10.8'], 5, ['11']],
    ['with another block that would end up in a main row', ['1', '2'], 2, ['1', '2']],
    ['where the zones run backwards', ['9', '10.1', '10.2'], 1, ['10.1', '10.2', '10.3']]
  ])('%s', (_, names, rowShift, expected) => {
    expect(move(names, rowShift)).toEqual(expected);
  });
});
