import {
  ChevronLeft,
  ChevronRight,
  Clipboard,
  Copy,
  CopyPlus,
  Eraser,
  FlipHorizontal2,
  Ghost,
  PaintBucket,
  Pencil,
  Scan,
  Scissors,
  Trash2
} from 'lucide-react';
import { type Command, CommandBar } from '@/components/transport/command_bar';
import LabeledSlider from '@/components/ui/labeled-slider';
import { Segmented } from '@/components/ui/segmented';
import { withModifier } from '@/lib/keyboard';
import { describeHold, type DrawTools, HOLDS } from '../../hooks/use_draw_tools';
import type { MatrixEditor } from '../../hooks/use_matrix_editor';
import type { Tool } from '../../lib/brush';
import { Filmstrip } from './filmstrip';

const TOOLS: [Tool, Pick<Command, 'label' | 'Icon' | 'shortcut'>][] = [
  ['pen', { label: 'Pen', Icon: Pencil, shortcut: 'B' }],
  ['eraser', { label: 'Eraser', Icon: Eraser, shortcut: 'E' }],
  ['fill', { label: 'Fill', Icon: PaintBucket, shortcut: 'G' }]
];
const SIZES = ['1', '2', '3', '5'] as const;

/** Tools to draw on the matrix above, and the frames of the song to choose from. */
export function FramesPanel({ editor, tools }: { editor: MatrixEditor; tools: DrawTools }) {
  const { brush, updateBrush, hold, cell, hasDrawing } = tools;
  const onDrawing = { isEnabled: hasDrawing };

  const drawing: Command[][] = [
    TOOLS.map(([tool, command]) => ({
      ...command,
      isEnabled: true,
      isOn: brush.tool === tool,
      onClick: () => updateBrush({ tool })
    })),
    [
      {
        label: 'Mirror',
        Icon: FlipHorizontal2,
        shortcut: 'M',
        isEnabled: true,
        isOn: brush.isMirrored,
        onClick: () => updateBrush({ isMirrored: !brush.isMirrored })
      },
      {
        label: 'Show the previous drawing faintly',
        Icon: Ghost,
        isEnabled: true,
        isOn: tools.showsPrevious,
        onClick: () => tools.setShowsPrevious(!tools.showsPrevious)
      }
    ]
  ];
  const editing: Command[][] = [
    [
      {
        label: 'Previous frame',
        Icon: ChevronLeft,
        shortcut: '←',
        isEnabled: cell > 0,
        onClick: () => tools.step(-1)
      },
      {
        label: 'Next frame',
        Icon: ChevronRight,
        shortcut: '→',
        isEnabled: cell < tools.cellCount - 1,
        onClick: () => tools.step(1)
      }
    ],
    [
      {
        label: 'Draw over what the phone shows',
        Icon: Scan,
        isEnabled: editor.isReady,
        onClick: tools.trace
      },
      {
        label: 'Repeat on the next frame',
        Icon: CopyPlus,
        shortcut: withModifier('D'),
        ...onDrawing,
        onClick: tools.repeat
      },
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
    ]
  ];

  return (
    <section aria-label="Draw frames" className="flex min-h-0 flex-1 flex-col gap-3 py-3">
      <div className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-2 px-3 sm:px-6">
        <CommandBar groups={drawing} />
        <Segmented
          label="Brush size"
          value={String(brush.size) as (typeof SIZES)[number]}
          isDisabled={brush.tool === 'fill'}
          options={SIZES.map((size) => ({ value: size, label: size, name: `${size} wide` }))}
          onChange={(size) => updateBrush({ size: Number(size) })}
        />
        <LabeledSlider
          label="Brush light"
          className="w-40 gap-1!"
          value={Math.round(brush.level / 2.55)}
          {...{ initial: 100, min: 0, max: 100, step: 1 }}
          format={(value) => `${value}%`}
          onChange={(value) => updateBrush({ level: Math.round(value * 2.55) })}
        />
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-5 gap-y-2 px-3 sm:px-6">
        <div className="flex gap-3">
          <CommandBar groups={editing} />
        </div>
        <Segmented
          label="Drawings per second"
          value={String(hold)}
          options={HOLDS.toReversed().map((frames) => ({
            value: String(frames),
            label: describeHold(frames),
            title: frames === 1 ? 'Every single frame' : `Each drawing lasts ${frames} frames`
          }))}
          onChange={(frames) => tools.setHold(Number(frames))}
        />
      </div>
      <Filmstrip editor={editor} tools={tools} />
    </section>
  );
}
