import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { kMaxBrightness } from '@/lib/consts';
import type { GlyphBlock } from '@/lib/glyph_model';
import { session } from '@/lib/session';
import {
  endGesture,
  history,
  importProject,
  redo,
  resetProject,
  setAudioDuration,
  startGesture,
  switchPhone,
  undo,
  useAppStore
} from '@/store';

const store = useAppStore.getState;
const row = (zone = 0) => store().items[zone];
const starts = (zone = 0) => row(zone).map((block) => block.startTimeMilis);
const select = (...blocks: GlyphBlock[]) =>
  store().selectIds(new Set(blocks.map((block) => block.id)));

beforeEach(() => {
  useAppStore.setState(useAppStore.getInitialState());
  resetProject('NP1');
  setAudioDuration(10_000);
  session.audioPosition = 0;
});

afterEach(() => vi.useRealTimers());

describe('undo and redo', () => {
  it('restores a moved block in one step, and redoes it', () => {
    store().addBlock(0, 1000);
    history().clear();
    store().moveSelected(500);
    expect(starts()).toEqual([1500]);
    undo();
    expect(starts()).toEqual([1000]);
    redo();
    expect(starts()).toEqual([1500]);
  });

  it('adds one entry for a new block, although adding also selects it', () => {
    store().addBlock(0, 1000);
    expect(row()[0].isSelected).toBe(true);
    expect(history().pastStates).toHaveLength(1);
    undo();
    expect(row()).toHaveLength(0);
  });

  it('ignores hovering, settings and selection', () => {
    store().addBlock(0, 1000);
    history().clear();
    store().setHoveredZones([1, 1]);
    store().updateSettings({ isZoneVisible: false });
    store().zoomIn();
    store().selectAll(false);
    store().selectAll();
    expect(history().pastStates).toHaveLength(0);
  });

  it('undoes a paste of several blocks in one step', () => {
    store().fillZones(0, 4, 0);
    store().selectAll();
    store().copySelected();
    history().clear();
    session.audioPosition = 5000;
    store().paste();
    expect(row(4)).toHaveLength(2);
    expect(history().pastStates).toHaveLength(1);
  });

  it('makes one step of a drag, and none of a drag that ends where it began', () => {
    store().addBlock(0, 1000);
    history().clear();
    const drag = (...shifts: number[]) => {
      const origin = store().items;
      startGesture();
      for (const shift of shifts) store().moveSelected(shift, 0, origin);
      endGesture();
    };
    drag(100, 300, 200);
    expect(starts()).toEqual([1200]);
    expect(history().pastStates).toHaveLength(1);
    drag(100, 0);
    expect(history().pastStates).toHaveLength(1);
    undo();
    expect(starts()).toEqual([1000]);
  });

  it('merges quick repeats on the same blocks only', () => {
    vi.useFakeTimers();
    store().fillZones(0, 1, 1000);
    vi.advanceTimersByTime(5000);
    history().clear();
    select(row(0)[0]);
    store().moveSelected(10);
    store().moveSelected(10);
    expect(history().pastStates).toHaveLength(1);
    select(row(1)[0]);
    store().moveSelected(10);
    expect(history().pastStates).toHaveLength(2);
    vi.advanceTimersByTime(5000);
    store().moveSelected(10);
    expect(history().pastStates).toHaveLength(3);
  });

  it('says what undo and redo will do', () => {
    store().fillZones(0, 2, 1000);
    expect(store().lastChange).toBe('Add 3 blocks');
    store().removeSelected();
    expect(store().lastChange).toBe('Delete 3 blocks');
    undo();
    expect(store().lastChange).toBe('Add 3 blocks');
    expect(history().futureStates.at(-1)?.lastChange).toBe('Delete 3 blocks');
  });

  it('starts empty after switching phones', () => {
    store().addBlock(0, 1000);
    resetProject('NP2');
    expect(Object.keys(store().items)).toHaveLength(33);
    expect(history().pastStates).toHaveLength(0);
  });
});

it('keeps blocks when switching to a phone with the same lights only', () => {
  switchPhone('NP2a');
  store().addBlock(24, 1000);
  switchPhone('NP2a_Plus');
  expect(store().phoneModel).toBe('NP2a_Plus');
  expect(starts(24)).toEqual([1000]);
  switchPhone('NP4a');
  expect(Object.values(store().items)).toEqual([[], [], [], [], [], []]);
});

describe('editing selected blocks', () => {
  beforeEach(() => store().addBlock(0, 1000));

  it('rebuilds the brightness when switching back to Constant Brightness', () => {
    store().updateSelected({ effectId: 5 });
    expect(row()[0].effectData).toContain(0);
    store().updateSelected({ effectId: 0 });
    expect(new Set(row()[0].effectData)).toEqual(new Set([kMaxBrightness]));
  });

  it('stops a resize at the next block', () => {
    store().addBlock(0, 2000);
    select(row()[0]);
    store().resizeSelected('end', 1500);
    expect(row()[0]).toMatchObject({ startTimeMilis: 1000, durationMilis: 1000 });
    store().resizeSelected('start', -5000);
    expect(row()[0]).toMatchObject({ startTimeMilis: 0, durationMilis: 2000 });
    expect(row()[0].effectData).toHaveLength(120);
  });

  it('moves selected blocks together, as far as there is room', () => {
    store().addBlock(0, 1500);
    select(...row());
    store().moveSelected(300);
    expect(starts()).toEqual([1300, 1800]);
    store().moveSelected(-1400);
    expect(starts()).toEqual([0, 500]);
  });

  it('moves blocks to other rows, with a zone that matches', () => {
    store().moveSelected(0, 2);
    expect(row(0)).toHaveLength(0);
    expect(row(2)[0]).toMatchObject({ glyphId: 2, startTimeMilis: 1000 });
  });

  it('splits at a time without changing the light', () => {
    store().updateSelected({ effectId: 2 });
    const before = row()[0].effectData;
    store().splitSelected(1200);
    expect(starts()).toEqual([1000, 1200]);
    expect(row().reduce((sum, block) => sum + block.durationMilis, 0)).toBe(500);
    expect(row()[0].effectData[3]).toBe(before[3]);
  });

  it('keeps rows sorted when a block jumps over another', () => {
    store().addBlock(0, 3000);
    select(row()[0]);
    store().moveSelected(5000);
    expect(starts()).toEqual([3000, 6000]);
  });

  it('keeps the light data of imported blocks when they are resized or dimmed', () => {
    const imported = { ...row()[0], effectId: 101, startingBrightness: 1000 };
    imported.effectData = imported.effectData.map((_, i) => (i % 2 ? 0 : 1000));
    store().importBlocks({ ...store().items, 0: [imported] });
    store().updateSelected({ startingBrightness: 500 });
    expect(row()[0].effectData.slice(0, 4)).toEqual([500, 0, 500, 0]);
    store().resizeSelected('end', -400);
    expect(row()[0].effectData).toEqual([500, 0, 500, 0, 500, 0]);
  });
});

describe('selection', () => {
  it('selects whole rows', () => {
    store().fillZones(0, 2, 0);
    const selectedRows = () => [0, 1, 2].filter((zone) => row(zone)[0].isSelected);
    store().selectRow(1, false);
    expect(selectedRows()).toEqual([1]);
    store().selectRow(2, true);
    expect(selectedRows()).toEqual([1, 2]);
  });

  it('replaces the selection unless it is additive', () => {
    store().fillZones(0, 1, 0);
    store().setSelected(row(0)[0], true);
    store().setSelected(row(1)[0], true);
    expect(row(0)[0].isSelected).toBe(false);
    store().setSelected(row(0)[0], true, true);
    expect(row(1)[0].isSelected).toBe(true);
  });
});

describe('clipboard', () => {
  beforeEach(() => store().addBlock(0, 0));

  it('can paste repeatedly, also after a cut', () => {
    store().cutSelected();
    expect(row()).toHaveLength(0);
    for (const position of [2000, 4000]) {
      session.audioPosition = position;
      store().paste();
    }
    expect(starts()).toEqual([2000, 4000]);
  });

  it('duplicates right after the selection, and selects the copy', () => {
    store().duplicateSelected();
    store().duplicateSelected();
    expect(starts()).toEqual([0, 500, 1000]);
    expect(row().map((block) => block.isSelected)).toEqual([false, false, true]);
  });

  it('uses the new block brightness for pasted light data when asked to', () => {
    store().copySelected();
    store().updateSettings({ overwritePasteBrightness: true, newBlockBrightness: 1000 });
    session.audioPosition = 3000;
    store().paste();
    expect(row()[1].effectData[0]).toBe(1000);
  });
});

it('generates blocks at the requested brightness', () => {
  const pattern = { start: 0, end: 3000, duration: 500, gap: 500, effectId: 0 };
  store().generateBlocks({ ...pattern, zone: 'all', brightness: 2048 });
  expect(starts(4)).toEqual([0, 1000, 2000]);
  expect(row(4)[0].effectData[0]).toBe(2048);
});

describe('importing a project', () => {
  const exported = () => {
    store().addBlock(0, 1000);
    store().addBlock(0, 9000);
    const json = JSON.stringify(store().items);
    resetProject();
    return json;
  };

  it('keeps blocks when the audio is not ready, then cuts off what does not fit', () => {
    const json = exported();
    setAudioDuration(0);
    importProject(json);
    expect(starts()).toEqual([1000, 9000]);
    setAudioDuration(9250);
    expect(row()[1].durationMilis).toBe(250);
    expect(row()[1].effectData).toHaveLength(15);
    setAudioDuration(5000);
    expect(starts()).toEqual([1000]);
  });

  it('ignores broken files and other phones', () => {
    const json = exported();
    store().addBlock(1, 0);
    const before = store().items;
    importProject('not json');
    importProject('{"0": [{"id": 1}]}');
    resetProject('NP2');
    importProject(json);
    expect(row(0)).toHaveLength(0);
    expect(before[1]).toHaveLength(1);
  });
});
