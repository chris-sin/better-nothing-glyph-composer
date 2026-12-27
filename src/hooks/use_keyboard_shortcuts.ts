import { useEffect } from 'react';
import { getSelected } from '@/lib/blocks';
import { isTyping } from '@/lib/keyboard';
import { session } from '@/lib/session';
import { beatStep } from '@/lib/snap';
import { redo, undo, useAppStore } from '@/store';

const kNudge = 10;
const kArrows: Record<string, [x: number, y: number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1]
};

/** Moves the selected blocks, or the playhead if there are none. Shift takes bigger steps. */
function moveWithArrows([x, y]: [number, number], isBig: boolean) {
  const { items, zoom, settings, moveSelected } = useAppStore.getState();
  const big = settings.hasBeatGrid ? beatStep(settings.bpm, zoom) : 100;
  if (getSelected(items).length > 0) moveSelected(x * (isBig ? big : kNudge), y);
  else if (x !== 0) session.seek(session.audioPosition + x * (isBig ? 1000 : big));
}

/** Returns what a key press should do, or undefined if it isn't a shortcut. */
function findShortcut(e: KeyboardEvent): (() => void) | undefined {
  const store = useAppStore.getState();
  if (!e.ctrlKey && !e.metaKey) {
    if (kArrows[e.code]) return () => moveWithArrows(kArrows[e.code], e.shiftKey);
    switch (e.code) {
      case 'Delete':
      case 'Backspace':
        return store.removeSelected;
      case 'Escape':
        return () => store.selectAll(false);
      case 'KeyS':
        return () => store.splitSelected(session.audioPosition);
      case 'Minus':
        return store.zoomOut;
      case 'Equal':
        return store.zoomIn;
    }
    return;
  }
  switch (e.code) {
    case 'KeyA':
      return e.altKey ? store.selectAtPlayhead : () => store.selectAll();
    case 'KeyC':
      return store.copySelected;
    case 'KeyX':
      return store.cutSelected;
    case 'KeyV':
      return () => store.paste();
    case 'KeyD':
      return store.duplicateSelected;
    case 'KeyZ':
      return e.shiftKey ? redo : undo;
    case 'KeyY':
      return redo;
  }
}

export function useKeyboardShortcuts(isActive: boolean) {
  const isEnabled = useAppStore((state) => state.settings.isKeyboardGestureEnabled);

  useEffect(() => {
    if (!isActive || !isEnabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      // Radio buttons and tabs have already used the arrow keys.
      if (e.defaultPrevented || isTyping(e.target)) return;
      const run = findShortcut(e);
      if (!run) return;
      e.preventDefault();
      run();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isActive, isEnabled]);
}
