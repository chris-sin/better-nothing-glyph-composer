import { ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import type { MouseEvent } from 'react';
import { IconButton } from '@/components/ui/icon-button';
import { getLongLights, isMainRow, type Row } from '@/lib/rows';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store';
import { useRowHover } from './use_row_hover';
import { getHeaderWidth } from './use_zoom';

function RowNumber({ row }: { row: Row }) {
  const height = useAppStore((state) => state.settings.timelineRowHeight);
  const { selectRow } = useAppStore.getState();
  return (
    <button
      type="button"
      {...useRowHover(row)}
      title="Select all blocks in this row"
      aria-label={`Select row ${row.name}`}
      onClick={(e) => selectRow(row.from, e.shiftKey || e.ctrlKey || e.metaKey, row.to)}
      className={cn(
        'flex w-full items-center justify-center border-t outline-none hover:bg-accent hover:text-foreground focus-visible:bg-accent',
        row.startsLight && 'border-line-strong',
        isMainRow(row) && 'font-semibold text-foreground'
      )}
      style={{ height }}
    >
      {row.name}
    </button>
  );
}

/** Runs along all rows of a long light, to turn them into one and back. */
function LightToggle({ row }: { row: Row }) {
  const { toggleLight } = useAppStore.getState();
  const isCollapsed = isMainRow(row);
  const Icon = isCollapsed ? ChevronRight : ChevronDown;
  const light = row.name.split('.')[0];
  const title = isCollapsed
    ? `Show the segments of light ${light}`
    : `Show light ${light} as one row`;
  const toggle = ({ currentTarget }: MouseEvent<HTMLElement>) => {
    toggleLight(row.light);
    // Collapsed from further down, the row would be above what is on screen.
    if (!isCollapsed)
      requestAnimationFrame(() => currentTarget.scrollIntoView({ block: 'nearest' }));
  };
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-expanded={!isCollapsed}
      onClick={toggle}
      className="flex w-4.5 shrink-0 scroll-mt-19 items-start justify-center border-r border-t border-t-line-strong bg-surface outline-none hover:bg-line-strong hover:text-foreground focus-visible:bg-line-strong"
    >
      {/* Stays in view while the rows of a very long light scroll by. */}
      <Icon className="sticky top-21 my-2.5 size-3.5" />
    </button>
  );
}

function CollapseAll({ lights }: { lights: number[] }) {
  const isCollapsed = useAppStore((state) => state.collapsedLights.length === lights.length);
  const { setCollapsedLights } = useAppStore.getState();
  return (
    <IconButton
      title={isCollapsed ? 'Show all segments' : 'Show every light as one row'}
      Icon={isCollapsed ? ChevronsUpDown : ChevronsDownUp}
      onClick={() => setCollapsedLights(isCollapsed ? [] : lights)}
    />
  );
}

/** The names of the rows. Stays in view while the timeline scrolls sideways. */
export function RowHeaders({ rows, topClass }: { rows: Row[]; topClass: string }) {
  const phoneModel = useAppStore((state) => state.phoneModel);
  const longLights = getLongLights(phoneModel);
  const lights = rows.filter((row) => row.startsLight).map((row) => row.light);

  return (
    <div
      className="sticky left-0 z-20 shrink-0 border-r bg-rail font-mono text-[11px] text-muted-foreground"
      style={{ width: getHeaderWidth(phoneModel) }}
    >
      <div className={cn('sticky top-0 z-10 flex items-end justify-center bg-rail pb-1', topClass)}>
        {longLights.length > 0 && <CollapseAll lights={longLights} />}
      </div>
      {lights.map((light) => {
        const own = rows.filter((row) => row.light === light);
        return (
          <div
            key={light}
            data-tour={light === longLights[0] ? 'long-light' : undefined}
            className="flex"
          >
            {longLights.includes(light) && <LightToggle row={own[0]} />}
            <div className="min-w-0 flex-1">
              {own.map((row) => (
                <RowNumber key={row.from} row={row} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
