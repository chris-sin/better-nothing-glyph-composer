import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useUndoable } from '@/matrix/hooks/use_undoable';
import { applyBrush, type Brush, footprint } from '@/matrix/lib/brush';
import {
  addDrawing,
  blankDrawing,
  CLEAR,
  copySpan,
  type Drawing,
  drawnSpans,
  pasteAt,
  setDrawing
} from '@/matrix/lib/drawings';
import { MATRICES } from '@/matrix/lib/matrix';
import { readProject, saveProject } from '@/matrix/lib/project_file';
import { EMPTY_SHOW } from '@/matrix/lib/show';

const matrix = MATRICES.NP4a_Pro;
const { size, center } = matrix;
const blank = blankDrawing(matrix);
const pen: Brush = { tool: 'pen', level: 200, size: 1, mirrorsColumns: false, mirrorsRows: false };
const paint = (brush: Partial<Brush>, from: [number, number], to = from, on = blank) =>
  applyBrush(on, { ...pen, ...brush }, from, to, matrix);
const pointsOf = (drawing: Drawing) =>
  [...drawing].flatMap((level, i) =>
    level === CLEAR ? [] : [[i % size, Math.floor(i / size)].join()]
  );

describe('brush', () => {
  it('draws one pixel, or everything on the way of a quick stroke', () => {
    expect(pointsOf(paint({}, [6, 6]))).toEqual(['6,6']);
    expect(pointsOf(paint({}, [3, 6], [7, 6]))).toEqual(['3,6', '4,6', '5,6', '6,6', '7,6']);
    expect(blank.every((level) => level === CLEAR)).toBe(true);
  });

  it('can be wider, but never leaves the round matrix', () => {
    expect(pointsOf(paint({ size: 3 }, [6, 6]))).toHaveLength(9);
    const corner = paint({ size: 5 }, [0, 0], [size - 1, 0]);
    corner.forEach((level, i) => level !== CLEAR && expect(matrix.pixels[i].visible).toBe(true));
    // Nothing comes out on the other side.
    const edge = pointsOf(paint({ size: 3 }, [0, center]));
    expect(edge.every((point) => Number(point.split(',')[0]) <= 1)).toBe(true);
  });

  it('mirrors, erases and draws darkness', () => {
    const both = paint({ mirrorsColumns: true }, [2, 6]);
    expect(pointsOf(both)).toEqual(['2,6', '10,6']);
    expect(pointsOf(paint({ tool: 'eraser' }, [2, 6], [2, 6], both))).toEqual(['10,6']);
    expect(paint({ level: 0 }, [6, 6])[6 * size + 6]).toBe(0);
  });

  it('mirrors top and bottom too, and both make four', () => {
    expect(pointsOf(paint({ mirrorsRows: true }, [6, 2]))).toEqual(['6,2', '6,10']);
    const four = paint({ mirrorsColumns: true, mirrorsRows: true }, [4, 3]);
    expect(pointsOf(four)).toEqual(['4,3', '8,3', '4,9', '8,9']);
    expect(
      footprint({ ...pen, mirrorsColumns: true, mirrorsRows: true }, [4, 3], matrix)
    ).toHaveLength(4);
  });

  it('draws the outline of rectangles and circles, in any direction', () => {
    const box = pointsOf(paint({ tool: 'rectangle' }, [8, 8], [4, 4]));
    expect(box).toHaveLength(16);
    expect(box).not.toContain('6,6');
    const circle = pointsOf(paint({ tool: 'ellipse' }, [3, 3], [9, 9]));
    expect(circle).toEqual(expect.arrayContaining(['6,3', '6,9', '3,6', '9,6']));
    for (const point of ['3,3', '6,6']) expect(circle).not.toContain(point);
  });

  it('moves a drawing without wrapping around', () => {
    const line = paint({}, [5, 6], [7, 6]);
    expect(pointsOf(paint({ tool: 'move' }, [0, 0], [1, -2], line))).toEqual(['6,4', '7,4', '8,4']);
    expect(pointsOf(paint({ tool: 'move' }, [0, 0], [6, 0], line))).toEqual(['11,6', '12,6']);
  });

  it('fills up to a line, and all LEDs of an empty matrix', () => {
    const leds = matrix.pixels.filter(({ visible }) => visible).length;
    expect(pointsOf(paint({ tool: 'fill' }, [6, 6]))).toHaveLength(leds);
    const wall = paint({}, [0, 6], [size - 1, 6]);
    const upper = paint({ tool: 'fill', level: 90 }, [6, 2], [6, 2], wall);
    expect(upper[2 * size + 6]).toBe(90);
    expect(upper[6 * size + 6]).toBe(200);
    expect(upper[9 * size + 6]).toBe(CLEAR);
  });
});

describe('drawings', () => {
  const [a, b] = [paint({}, [6, 6]), paint({}, [5, 5])];
  const drawings = setDrawing(setDrawing(new Map(), { from: 0, to: 3 }, a), { from: 5, to: 6 }, b);

  it('last as long as asked, and disappear when nothing is left of them', () => {
    expect(drawnSpans(drawings)).toEqual([
      { from: 0, to: 3 },
      { from: 5, to: 6 }
    ]);
    expect(setDrawing(drawings, { from: 0, to: 6 }, blank).size).toBe(0);
    expect(drawings.size).toBe(4);
  });

  it('are pasted with their gaps, and not beyond the song', () => {
    const copied = copySpan(drawings, { from: 2, to: 6 });
    expect([...pasteAt(drawings, copied, 4, 7).keys()].sort()).toEqual([0, 1, 2, 4]);
  });

  it('lie over the effect, or on black', () => {
    const levels = new Array(matrix.pixels.length).fill(50);
    const [over, alone] = [false, true].map((hides) => addDrawing(levels, a, hides));
    expect([over[6 * size + 6], over[0]]).toEqual([200, 50]);
    expect([alone[6 * size + 6], alone[0]]).toEqual([200, 0]);
    expect(addDrawing(levels, undefined, true)).toBe(levels);
  });

  describe('project file', () => {
    const show = {
      ...EMPTY_SHOW,
      effectId: 'ripple',
      paramsByEffect: { ripple: { rings: 4 } },
      drawings
    };

    it('brings everything back', () => {
      expect(readProject(saveProject(show, matrix), matrix)).toEqual({
        ...show,
        cover: undefined
      });
    });

    it.each([
      ['no JSON', 'hello'],
      ['a project of the timeline', '{"0":[]}'],
      ['an unknown effect', saveProject({ ...show, effectId: 'nope' }, matrix)],
      ['a broken drawing', saveProject(show, matrix).replace('[-1,', '["x",')]
    ])('refuses %s', (_, json) => {
      expect(() => readProject(json, matrix)).toThrow('not a project');
    });

    it('refuses drawings for another matrix', () => {
      expect(() => readProject(saveProject(show, matrix), MATRICES.NP3)).toThrow('another matrix');
    });
  });
});

describe('undo', () => {
  it('takes back one step at a time, and a whole stroke at once', () => {
    const { result } = renderHook(() => useUndoable({ value: 0 }));
    const commit = (value: number, key?: string) =>
      act(() => result.current.commit({ value }, `Set ${value}`, key));
    commit(1);
    act(() => result.current.startGesture());
    [2, 3, 4].forEach((value) => commit(value));
    act(() => result.current.endGesture());
    commit(5, 'slider');
    commit(6, 'slider');
    expect(result.current.undoable).toBe('Set 6');

    const seen = [4, 1, 0].map(() => {
      act(() => result.current.undo());
      return result.current.value.value;
    });
    expect(seen).toEqual([4, 1, 0]);
    expect(result.current.undoable).toBeUndefined();
    act(() => result.current.redo());
    expect(result.current.value.value).toBe(1);

    commit(9);
    expect(result.current.redoable).toBeUndefined();
    act(() => result.current.reset((all) => all));
    expect(result.current).toMatchObject({ value: { value: 9 }, undoable: undefined });
  });
});
