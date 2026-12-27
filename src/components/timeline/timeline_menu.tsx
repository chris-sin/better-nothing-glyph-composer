import { type MouseEvent, type ReactNode, useState } from 'react';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger
} from '@/components/ui/context-menu';
import { getSelected } from '@/lib/blocks';
import { kEffectNames } from '@/lib/effects';
import { withModifier } from '@/lib/keyboard';
import { getRowBlocks, isMainRow, type Row } from '@/lib/rows';
import { session } from '@/lib/session';
import { useAppStore } from '@/store';
import { getCurrentRows } from '@/store/rows';

export const kRowHint = 'Double tap to add a new glyph block';

function BlockItems() {
  const selected = useAppStore((state) => state.items);
  const effects = new Set(getSelected(selected).map((block) => block.effectId));
  const store = useAppStore.getState();
  const items = [
    ['Duplicate', 'D', store.duplicateSelected],
    ['Copy', 'C', store.copySelected],
    ['Cut', 'X', store.cutSelected]
  ] as const;

  return (
    <>
      {items.map(([name, key, run]) => (
        <ContextMenuItem key={name} onSelect={run}>
          {name}
          <ContextMenuShortcut>{withModifier(key)}</ContextMenuShortcut>
        </ContextMenuItem>
      ))}
      <ContextMenuItem onSelect={() => store.splitSelected(session.audioPosition)}>
        Split at the playhead
        <ContextMenuShortcut>S</ContextMenuShortcut>
      </ContextMenuItem>
      <ContextMenuItem onSelect={store.removeSelected}>
        Delete
        <ContextMenuShortcut>Del</ContextMenuShortcut>
      </ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuLabel>Effect</ContextMenuLabel>
      <ContextMenuRadioGroup
        value={effects.size === 1 ? String([...effects][0]) : ''}
        onValueChange={(id) => store.updateSelected({ effectId: +id })}
      >
        {Object.entries(kEffectNames).map(([id, name]) => (
          <ContextMenuRadioItem key={id} value={id}>
            {name}
          </ContextMenuRadioItem>
        ))}
      </ContextMenuRadioGroup>
    </>
  );
}

function RowItems({ row, time }: { row: Row; time: number }) {
  const canPaste = useAppStore((state) => state.clipboard.length > 0);
  const store = useAppStore.getState();
  return (
    <>
      <ContextMenuItem onSelect={() => store.fillZones(row.from, row.to, time)}>
        {isMainRow(row) ? 'Add to all segments here' : 'Add a block here'}
      </ContextMenuItem>
      <ContextMenuItem disabled={!canPaste} onSelect={() => store.paste(time)}>
        Paste here
      </ContextMenuItem>
      <ContextMenuItem onSelect={() => store.selectRow(row.from, false, row.to)}>
        Select this row
      </ContextMenuItem>
      <ContextMenuItem onSelect={store.selectAtPlayhead}>Select at the playhead</ContextMenuItem>
    </>
  );
}

/** One right-click menu for all rows and blocks inside it. */
export function TimelineMenu({ children }: { children: ReactNode }) {
  const [row, setRow] = useState<{ row: Row; time: number } | null>(null);

  const onContextMenu = (e: MouseEvent<HTMLElement>) => {
    const { items, zoom, settings, setSelected } = useAppStore.getState();
    const { left, top } = e.currentTarget.getBoundingClientRect();
    const row = getCurrentRows()[Math.floor((e.clientY - top) / settings.timelineRowHeight)];
    if (!row) return;
    const id = (e.target as Element).closest<HTMLElement>('[data-block-id]')?.dataset.blockId;
    const members = getRowBlocks(items, row).find((shown) => shown.id === id)?.members;
    if (members && !members.some((block) => block.isSelected)) setSelected(members, true);
    setRow(members ? null : { row, time: ((e.clientX - left) / zoom) * 1000 });
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild onContextMenu={onContextMenu}>
        {children}
      </ContextMenuTrigger>
      <ContextMenuContent>{row ? <RowItems {...row} /> : <BlockItems />}</ContextMenuContent>
    </ContextMenu>
  );
}
