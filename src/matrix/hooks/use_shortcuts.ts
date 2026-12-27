import { useEffect, useEffectEvent } from 'react';
import { isTyping } from '@/lib/keyboard';
import { TOOLS } from '../components/frames/tools';
import type { DrawTools } from './use_draw_tools';
import type { MatrixEditor } from './use_matrix_editor';

/** Whether what has the focus uses this key itself. */
function needsKey({ target, code, ctrlKey, metaKey }: KeyboardEvent): boolean {
  if (!(target instanceof Element) || !isTyping(target)) return false;
  if (target.closest('[role=dialog]')) return true;
  const isCommand = ctrlKey || metaKey;
  if (target.matches('[role=slider]')) return !isCommand && /^(Arrow|Home|End|Page)/.test(code);
  if (target.matches('[role=switch], [role=combobox]')) return !isCommand;
  // Text fields copy, paste and undo by themselves, but don't save.
  return !(isCommand && code === 'KeyS');
}

/** Shortcuts of the matrix editor. Those of the tools only work while drawing. */
export function useShortcuts(editor: MatrixEditor, tools: DrawTools, isDrawing: boolean) {
  const find = (e: KeyboardEvent): (() => void) | undefined => {
    const { playback, history } = editor;
    if (e.ctrlKey || e.metaKey) {
      if (e.code === 'KeyS') return editor.save;
      if (e.code === 'KeyZ') return e.shiftKey ? history.redo : history.undo;
      if (e.code === 'KeyY') return history.redo;
      if (!isDrawing) return;
      const edits: Record<string, () => void> = {
        KeyC: tools.copy,
        KeyX: tools.cut,
        KeyV: tools.canPaste ? tools.paste : () => {},
        KeyD: tools.repeat
      };
      return edits[e.code];
    }
    const step = (by: number) => () =>
      isDrawing ? tools.step(by) : playback.seek(playback.getFrame() + by);
    const keys: Record<string, () => void> = {
      ArrowLeft: step(-1),
      ArrowRight: step(1),
      Home: () => playback.seek(0),
      End: () => playback.seek(playback.frameCount - 1),
      KeyL: () => playback.setIsLooping(!playback.isLooping)
    };
    if (e.code === 'Space') return e.repeat ? () => {} : playback.toggle;
    if (!isDrawing) return keys[e.code];
    return {
      ...keys,
      ...Object.fromEntries(
        TOOLS.map(({ tool, key }) => [`Key${key}`, () => tools.updateBrush({ tool })])
      ),
      KeyM: () => {
        const side = e.shiftKey ? 'mirrorsRows' : 'mirrorsColumns';
        tools.updateBrush({ [side]: !tools.brush[side] });
      },
      Delete: () => tools.remove(),
      Backspace: () => tools.remove(),
      Escape: tools.selectNone
    }[e.code];
  };

  const onKeyDown = useEffectEvent((e: KeyboardEvent) => {
    // Radio buttons and tabs have already used the arrow keys.
    if (e.defaultPrevented || needsKey(e)) return;
    const run = find(e);
    if (!run) return;
    e.preventDefault();
    run();
  });

  useEffect(() => {
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
