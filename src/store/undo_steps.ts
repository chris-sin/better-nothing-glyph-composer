import type { GlyphStore } from '@/lib/glyph_model';

/** Changes further apart than this many milliseconds are separate undo steps. */
const kMergeWindow = 1000;

/**
 * Decides which changes belong together. Quick changes with the same `mergeKey`, such as typing a
 * number or holding an arrow key, are one undo step, and so is everything within a gesture.
 */
export function createUndoSteps(now = () => Date.now()) {
  let last: { key?: string; time: number } = { time: 0 };
  let gesture: { origin: GlyphStore; hasChanged: boolean } | null = null;

  return {
    isNewStep(mergeKey?: string): boolean {
      if (gesture) {
        const isFirst = !gesture.hasChanged;
        gesture.hasChanged = true;
        return isFirst;
      }
      const previous = last;
      last = { key: mergeKey, time: now() };
      return (
        mergeKey === undefined ||
        previous.key !== mergeKey ||
        last.time - previous.time > kMergeWindow
      );
    },
    startGesture(origin: GlyphStore) {
      gesture = { origin, hasChanged: false };
    },
    /** Returns the blocks from before the gesture, if it changed any. */
    endGesture(): GlyphStore | undefined {
      const origin = gesture?.hasChanged ? gesture.origin : undefined;
      gesture = null;
      last = { time: 0 };
      return origin;
    },
    /** Undoing in between starts a new step too. */
    reset() {
      gesture = null;
      last = { time: 0 };
    }
  };
}
