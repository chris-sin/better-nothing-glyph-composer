import type { RefObject } from 'react';
import { getRowBlocks, isMainRow, mergeMembers } from '@/lib/rows';
import { useAppStore } from '@/store';
import { useRows } from '@/store/rows';
import { TimelineBlock } from './timeline_block';
import { useVisibleRange } from './use_visible_range';

/**
 * The blocks of all rows that are on screen. They are not inside their rows, and keep the same
 * order, because an element that is moved in the page would lose the pointer that is dragging it.
 */
export function BlockLayer({ scrollRef }: { scrollRef: RefObject<HTMLElement | null> }) {
  const items = useAppStore((state) => state.items);
  const rows = useRows();
  const [from, to] = useVisibleRange(scrollRef);

  const visible = rows
    .flatMap((row, index) =>
      getRowBlocks(items, row)
        .filter(({ start, end }) => start < to && end > from)
        .map((shown) => ({ row, index, shown }))
    )
    .sort((a, b) => (a.shown.id < b.shown.id ? -1 : 1));

  return visible.map(({ row, index, shown }) => (
    <TimelineBlock
      key={shown.id}
      block={mergeMembers(shown, row)}
      rowIndex={index}
      // Left out for normal rows, so that blocks that didn't change aren't drawn again.
      group={isMainRow(row) ? { ...shown, segments: row.to - row.from + 1 } : undefined}
    />
  ));
}
