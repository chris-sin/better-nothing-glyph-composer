import { describe, expect, it } from 'vitest';
import { CATEGORIES } from '@/np3/effects';
import { matchesQuery } from '@/np3/lib/search';

const find = (query: string) =>
  CATEGORIES.flatMap(({ name, effects }) =>
    effects.filter((effect) => matchesQuery(query, effect.name, name, effect.description))
  ).map(({ id }) => id);

describe('searching effects', () => {
  it.each(['', '  ', '?'])('finds everything for "%s"', (query) => {
    expect(find(query)).toHaveLength(83);
  });

  it('finds part of a title, but only the start of other words', () => {
    expect(find('scope')).toContain('oscilloscope');
    expect(matchesQuery('ear', 'Halo', 'Music', 'clear light')).toBe(false);
    expect(matchesQuery('cle', 'Halo', 'Music', 'clear light')).toBe(true);
  });

  it('ignores case and accents, and also looks at the category', () => {
    expect(find('RÉTRO')).toContain('turntable');
  });

  it('needs every word to match', () => {
    expect(find('night drive')).toEqual(['night-drive']);
    expect(find('night zzqx')).toEqual([]);
  });
});
