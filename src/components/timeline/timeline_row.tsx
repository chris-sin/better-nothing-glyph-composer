import { isMainRow, type Row } from '@/lib/rows';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store';
import { kRowHint } from './timeline_menu';
import { useRowHover } from './use_row_hover';

/** The empty background of a row. Blocks are drawn on top by `BlockLayer`. */
export function TimelineRow({ row, index }: { row: Row; index: number }) {
  const height = useAppStore((state) => state.settings.timelineRowHeight);
  return (
    <div
      {...useRowHover(row)}
      title={isMainRow(row) ? `${kRowHint} to all segments` : kRowHint}
      data-row={index}
      className={cn(
        'select-none border-t transition-colors hover:bg-surface',
        row.startsLight && 'border-line-strong'
      )}
      style={{ height }}
    />
  );
}
