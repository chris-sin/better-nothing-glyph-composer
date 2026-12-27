const fold = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
const wordsOf = (text: string) => fold(text).match(/[\p{L}\p{N}]+/gu) ?? [];

/**
 * Whether every word of the query is part of the title or starts a word of the other texts.
 * Ignores case and accents. An empty query matches everything.
 */
export function matchesQuery(query: string, title: string, ...others: string[]): boolean {
  const words = [title, ...others].flatMap(wordsOf);
  return wordsOf(query).every(
    (typed) => fold(title).includes(typed) || words.some((word) => word.startsWith(typed))
  );
}
