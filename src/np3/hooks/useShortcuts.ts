import { useEffect, useEffectEvent } from 'react';

interface ShortcutActions {
  togglePlay: () => void;
  step: (frames: number) => void;
  stop: () => void;
  save: () => void;
  openAdvancedEditor: () => void;
  closeDialogs: () => void;
}

const TEXT_FIELD = 'input:not([type=range]):not([type=checkbox]), textarea, [contenteditable]';

/** Whether the focused element needs this key itself, such as a text field or a slider. */
function isKeyInUse({ target, code }: KeyboardEvent): boolean {
  if (!(target instanceof Element)) return false;
  if (target.matches(TEXT_FIELD)) return true;
  // Buttons that were reached with the keyboard are pressed with the space bar.
  if (code === 'Space') return target.matches('input, button:focus-visible');
  return target.matches('input[type=range], [role=slider]');
}

export function useShortcuts(actions: ShortcutActions) {
  const handleKeyDown = useEffectEvent((event: KeyboardEvent) => {
    const run = (action: () => void) => {
      event.preventDefault();
      action();
    };

    if (event.code === 'Escape') return actions.closeDialogs();
    if (event.ctrlKey || event.metaKey) {
      if (event.code === 'KeyS') run(event.shiftKey ? actions.stop : actions.save);
      if (event.code === 'KeyE') run(actions.openAdvancedEditor);
      return;
    }
    if (isKeyInUse(event)) return;
    if (event.code === 'Space') run(actions.togglePlay);
    if (event.code === 'ArrowLeft') run(() => actions.step(-1));
    if (event.code === 'ArrowRight') run(() => actions.step(1));
  });

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
