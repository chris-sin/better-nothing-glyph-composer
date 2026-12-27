import { describe, expect, it } from 'vitest';
import { formatTenths } from '@/lib/time';
import { moveTrim, takePart } from '@/lib/trim';

const range = { start: 10, end: 40 };

describe('moveTrim', () => {
  it.each([
    ['start', 5, { start: 15, end: 40 }],
    ['start', -20, { start: 0, end: 40 }],
    ['start', 100, { start: 39, end: 40 }],
    ['end', 5, { start: 10, end: 45 }],
    ['end', 100, { start: 10, end: 60 }],
    ['end', -100, { start: 10, end: 11 }],
    ['whole', 5, { start: 15, end: 45 }],
    ['whole', 100, { start: 30, end: 60 }],
    ['whole', -100, { start: 0, end: 30 }]
  ] as const)('moves %s by %i s within the song', (part, seconds, expected) => {
    expect(moveTrim(range, part, seconds, 60)).toEqual(expected);
  });

  it('leaves a song shorter than the minimum whole', () => {
    expect(moveTrim({ start: 0, end: 0.4 }, 'start', 1, 0.4)).toEqual({ start: 0, end: 0.4 });
    expect(moveTrim({ start: 0, end: 0.4 }, 'end', -1, 0.4)).toEqual({ start: 0, end: 0.4 });
  });
});

describe('takePart', () => {
  it('keeps the start if there is room, and moves it back if not', () => {
    expect(takePart(10, 30, 60)).toEqual({ start: 10, end: 40 });
    expect(takePart(50, 30, 60)).toEqual({ start: 30, end: 60 });
    expect(takePart(5, 30, 20)).toEqual({ start: 0, end: 20 });
  });
});

it('formatTenths shows minutes, seconds and tenths', () => {
  expect([0, 0.3, 9.96, 60, 83.25].map(formatTenths)).toEqual([
    '0:00.0',
    '0:00.3',
    '0:09.9',
    '1:00.0',
    '1:23.2'
  ]);
});
