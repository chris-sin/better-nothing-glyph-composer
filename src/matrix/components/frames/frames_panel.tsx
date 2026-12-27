import {
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Copy,
  CopyPlus,
  PencilLine,
  Scissors,
  Trash2
} from 'lucide-react';
import { type Command, CommandBar } from '@/components/transport/command_bar';
import { Button } from '@/components/ui/button';
import { Segmented } from '@/components/ui/segmented';
import { withModifier } from '@/lib/keyboard';
import { type DrawTools, HOLDS } from '../../hooks/use_draw_tools';
import type { MatrixEditor } from '../../hooks/use_matrix_editor';
import { FPS } from '../../lib/matrix';
import { BrushBar } from './brush_bar';
import { Filmstrip } from './filmstrip';

/** Tools to draw on the matrix above, and the frames of the song to choose from. */
export function FramesPanel({ editor, tools }: { editor: MatrixEditor; tools: DrawTools }) {
  const { cell, cellCount, hasDrawing, hold } = tools;
  const onDrawing = { isEnabled: hasDrawing };
  const step = (label: string, Icon: Command['Icon'], by: number, shortcut: string) => ({
    ...{ label, Icon, shortcut },
    isEnabled: cell + by >= 0 && cell + by < cellCount,
    onClick: () => tools.step(by)
  });
  const editing: Command[] = [
    {
      label: 'Cut',
      Icon: Scissors,
      shortcut: withModifier('X'),
      ...onDrawing,
      onClick: tools.cut
    },
    { label: 'Copy', Icon: Copy, shortcut: withModifier('C'), ...onDrawing, onClick: tools.copy },
    {
      label: 'Paste',
      Icon: Clipboard,
      shortcut: withModifier('V'),
      isEnabled: tools.canPaste,
      onClick: tools.paste
    },
    {
      label: 'Delete drawing',
      Icon: Trash2,
      shortcut: 'Del',
      ...onDrawing,
      onClick: () => tools.remove()
    }
  ];

  return (
    <section
      aria-label="Draw frames"
      className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto py-3"
    >
      <BrushBar tools={tools} />
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-5 gap-y-2 border-t px-3 pt-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex items-center">
            <CommandBar groups={[[step('Previous frame', ChevronLeft, -1, '←')]]} />
            <span className="min-w-14 text-center font-mono text-xs tabular-nums">
              {cell + 1}
              <span className="text-muted-foreground"> / {cellCount}</span>
            </span>
            <CommandBar groups={[[step('Next frame', ChevronRight, 1, '→')]]} />
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled={!hasDrawing}
            title={`Copies this drawing to the next frame and goes there (${withModifier('D')})`}
            onClick={tools.repeat}
          >
            <CopyPlus /> Repeat
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!editor.isReady}
            title="Turns the light of the effect in this frame into a drawing that you can change"
            onClick={tools.trace}
          >
            <PencilLine /> Trace effect
          </Button>
          <div className="flex">
            <CommandBar groups={[editing]} />
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-[11px] text-muted-foreground" aria-hidden>
            Drawings per second
          </span>
          <Segmented
            label="Drawings per second"
            value={String(hold)}
            options={HOLDS.toReversed().map((frames) => ({
              value: String(frames),
              label: String(FPS / frames),
              title: `Each drawing stays for ${(frames / FPS).toFixed(2)} seconds`
            }))}
            onChange={(frames) => tools.setHold(Number(frames))}
          />
        </div>
      </div>
      <Filmstrip editor={editor} tools={tools} />
    </section>
  );
}
