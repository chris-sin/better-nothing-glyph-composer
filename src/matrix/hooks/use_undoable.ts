import { useCallback, useState } from 'react';
import { createUndoSteps } from '@/store/undo_steps';

const LIMIT = 100;

interface Version<T> {
  value: T;
  /** What the change to this version did, such as "Draw". Undo and redo show it. */
  change: string;
}

interface History<T> {
  past: Version<T>[];
  present: Version<T>;
  future: Version<T>[];
}

/** A state whose changes can be undone. */
export function useUndoable<T extends object>(initial: T) {
  const [{ past, present, future }, setHistory] = useState<History<T>>({
    past: [],
    present: { value: initial, change: '' },
    future: []
  });
  const [steps] = useState(() => createUndoSteps<T>());

  /** See `createUndoSteps` for `mergeKey`. */
  const commit = useCallback(
    (changes: Partial<T> | ((value: T) => Partial<T>), change: string, mergeKey?: string) => {
      const isNewStep = steps.isNewStep(mergeKey);
      setHistory(({ past, present }) => {
        const { value } = present;
        const next = typeof changes === 'function' ? changes(value) : changes;
        return {
          past: isNewStep ? [...past, present].slice(-LIMIT) : past,
          present: { value: { ...value, ...next }, change },
          future: []
        };
      });
    },
    [steps]
  );

  /** Starts over with something that can't be undone, such as another song. */
  const reset = useCallback(
    (update: (value: T) => T) => {
      steps.reset();
      setHistory(({ present }) => ({
        past: [],
        present: { value: update(present.value), change: '' },
        future: []
      }));
    },
    [steps]
  );

  return {
    value: present.value,
    commit,
    reset,
    /** Everything until `endGesture` is one step. */
    startGesture: () => steps.startGesture(present.value),
    endGesture: () => void steps.endGesture(),
    undoable: past.length > 0 ? present.change : undefined,
    redoable: future[0]?.change,
    undo: () => {
      steps.reset();
      setHistory((all) => {
        const previous = all.past.at(-1);
        if (!previous) return all;
        return {
          past: all.past.slice(0, -1),
          present: previous,
          future: [all.present, ...all.future]
        };
      });
    },
    redo: () => {
      steps.reset();
      setHistory((all) => {
        const [next, ...future] = all.future;
        return next ? { past: [...all.past, all.present], present: next, future } : all;
      });
    }
  };
}
