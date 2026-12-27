import { type MouseEvent, type Ref, type RefObject, useRef } from 'react';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store';
import { getCurrentRows, useRows } from '@/store/rows';
import { BeatLines, SnapLine } from './beat_lines';
import { BlockLayer } from './block_layer';
import { RowHeaders } from './row_header';
import { TimelineMenu } from './timeline_menu';
import { TimelineRow } from './timeline_row';
import { useAreaSelection } from './use_area_selection';
import { snapToBeat } from './use_block_gestures';

type Props = {
  scrollRef: RefObject<HTMLDivElement | null>;
  waveRef: Ref<HTMLDivElement>;
  playheadRef: Ref<HTMLDivElement>;
  isReady: boolean;
};

const kWaveHeight = 'h-19';

function onDoubleClick(e: MouseEvent<HTMLElement>) {
  const index = (e.target as HTMLElement).dataset.row;
  if (index === undefined) return;
  const { from, to } = getCurrentRows()[+index];
  const { fillZones, zoom } = useAppStore.getState();
  const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
  fillZones(from, to, snapToBeat((x / zoom) * 1000));
}

export function TimelineEditor({ scrollRef, waveRef, playheadRef, isReady }: Props) {
  const width = useAppStore((state) => (state.audioDuration / 1000) * state.zoom);
  const rowsRef = useRef<HTMLDivElement>(null);
  const box = useAreaSelection(rowsRef);
  const rows = useRows();

  return (
    <div className="flex-1 overflow-auto" ref={scrollRef}>
      <div className="flex w-max min-w-full">
        <RowHeaders rows={rows} topClass={kWaveHeight} />
        <div className="relative" style={width ? { width } : { flexGrow: 1 }}>
          <div
            ref={waveRef}
            data-waveform
            title="Click or drag to move the playhead. Double-click to add a loop."
            className={cn(
              'sticky top-0 z-10 cursor-col-resize bg-background transition-colors hover:bg-surface',
              kWaveHeight
            )}
          />
          <TimelineMenu>
            <div
              ref={rowsRef}
              data-rows
              className="relative border-b"
              onDoubleClick={onDoubleClick}
            >
              {rows.map((row, i) => (
                <TimelineRow key={row.from} row={row} index={i} />
              ))}
              <BeatLines />
              <BlockLayer scrollRef={scrollRef} />
              <SnapLine />
              {box && (
                <div
                  className="pointer-events-none absolute z-10 rounded-xs border border-white bg-white/20"
                  style={{ left: box.x, top: box.y, width: box.width, height: box.height }}
                />
              )}
            </div>
          </TimelineMenu>
          <div
            ref={playheadRef}
            id="playing_indicator"
            className={cn(
              'pointer-events-none absolute top-0 z-15 h-full w-0.5 bg-signal',
              !isReady && 'hidden'
            )}
          >
            {/* The grip belongs to the waveform, where the playhead can be moved. */}
            <span className="sticky top-0 -ml-1.25 block h-3.5 w-3 rounded-b-full bg-signal" />
          </div>
        </div>
      </div>
    </div>
  );
}
