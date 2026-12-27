import {
  AudioLines,
  Clipboard,
  Copy,
  CopyPlus,
  type LucideIcon,
  Magnet,
  Redo2,
  Scissors,
  SquareDashed,
  SquareDashedMousePointer,
  Trash2,
  Undo2
} from 'lucide-react';
import { IconButton } from '@/components/ui/icon-button';
import { getSelected } from '@/lib/blocks';
import { withModifier } from '@/lib/keyboard';
import { session } from '@/lib/session';
import { countBlocks, redo, undo, useAppStore, useHistory } from '@/store';

type Command = {
  label: string;
  Icon: LucideIcon;
  shortcut?: string;
  /** Added to the tooltip. */
  detail?: string;
  isEnabled: boolean;
  /** Only for buttons that stay on or off. */
  isOn?: boolean;
  onClick: () => void;
};

export function EditCommands() {
  const undoable = useAppStore((state) => state.lastChange);
  const canUndo = useHistory((state) => state.pastStates.length > 0);
  const redoable = useHistory((state) => state.futureStates.at(-1)?.lastChange);
  const hasBlocks = useAppStore((state) => countBlocks(state.items) > 0);
  const hasSelection = useAppStore((state) => getSelected(state.items).length > 0);
  const isAllSelected = useAppStore(
    (state) =>
      hasSelection && Object.values(state.items).every((row) => row.every((b) => b.isSelected))
  );
  const canPaste = useAppStore((state) => state.clipboard.length > 0);
  const hasAudio = useAppStore((state) => state.audioDuration > 0);
  const { isSnapOn, hasBeatGrid } = useAppStore((state) => state.settings);
  const { updateSettings, ...store } = useAppStore.getState();

  const onSelection = { isEnabled: hasSelection };

  const groups: Command[][] = [
    [
      {
        label: 'Undo',
        Icon: Undo2,
        shortcut: withModifier('Z'),
        detail: canUndo ? undoable : undefined,
        isEnabled: canUndo,
        onClick: undo
      },
      {
        label: 'Redo',
        Icon: Redo2,
        shortcut: withModifier('Y'),
        detail: redoable,
        isEnabled: redoable !== undefined,
        onClick: redo
      }
    ],
    [
      {
        label: 'Split at the playhead',
        Icon: Scissors,
        shortcut: 'S',
        ...onSelection,
        onClick: () => store.splitSelected(session.audioPosition)
      },
      {
        label: 'Duplicate',
        Icon: CopyPlus,
        shortcut: withModifier('D'),
        ...onSelection,
        onClick: store.duplicateSelected
      },
      {
        label: 'Copy',
        Icon: Copy,
        shortcut: withModifier('C'),
        ...onSelection,
        onClick: store.copySelected
      },
      {
        label: 'Paste at the playhead',
        Icon: Clipboard,
        shortcut: withModifier('V'),
        isEnabled: canPaste,
        onClick: () => store.paste()
      },
      {
        label: 'Delete',
        Icon: Trash2,
        shortcut: 'Del',
        ...onSelection,
        onClick: store.removeSelected
      }
    ],
    [
      {
        label: isAllSelected ? 'Select none' : 'Select all',
        Icon: isAllSelected ? SquareDashed : SquareDashedMousePointer,
        shortcut: isAllSelected ? 'Esc' : withModifier('A'),
        isEnabled: hasBlocks,
        onClick: () => store.selectAll(!isAllSelected)
      },
      {
        label: 'Snap while dragging',
        Icon: Magnet,
        isEnabled: hasAudio,
        isOn: isSnapOn,
        onClick: () => updateSettings({ isSnapOn: !isSnapOn })
      },
      {
        label: 'Show the beat',
        Icon: AudioLines,
        isEnabled: hasAudio,
        isOn: hasBeatGrid,
        onClick: () => updateSettings({ hasBeatGrid: !hasBeatGrid })
      }
    ]
  ];

  return groups.map((commands, i) => (
    <div key={i} className="flex gap-0.5">
      {commands.map(({ label, Icon, shortcut, detail, isEnabled, isOn, onClick }) => (
        <IconButton
          key={label}
          label={label}
          title={`${label}${detail ? `: ${detail}` : ''}${shortcut ? ` (${shortcut})` : ''}`}
          Icon={Icon}
          aria-pressed={isOn}
          disabled={!isEnabled}
          onClick={onClick}
        />
      ))}
    </div>
  ));
}
