import { memo } from 'react';
import { kMaxBrightness } from '@/lib/consts';
import { kEffectNames } from '@/lib/effects';
import type { GlyphBlock } from '@/lib/glyph_model';
import type { RowBlock } from '@/lib/rows';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store';
import { useBlockGestures } from './use_block_gestures';

/** Shorter blocks have room for one handle only. */
const kTwoHandlesWidth = 28;

const kBlockHint = 'Drag to move, drag an end to resize, right click for more';

const seconds = (milis: number) => (milis / 1000).toFixed(2);

/** What a block in a main row stands for. */
type Group = RowBlock & { segments: number };

function describeGroup({ members, segments, isWhole }: Group): string {
  if (isWhole) return `The same block on all ${segments} segments`;
  const lit = new Set(members.map((block) => block.glyphId)).size;
  return `Different blocks on ${lit} of ${segments} segments. Double-click to show them.`;
}

const nameEffect = (members: GlyphBlock[]) =>
  new Set(members.map((block) => block.effectId)).size > 1
    ? 'Mixed'
    : (kEffectNames[members[0].effectId] ?? 'Imported light');

const describe = (block: GlyphBlock, members: GlyphBlock[], hint: string) =>
  [
    hint,
    `Start Time: ${seconds(block.startTimeMilis)} s`,
    `Duration: ${seconds(block.durationMilis)} s`,
    `Effect: ${nameEffect(members)}`,
    `Starting Brightness: ${((block.effectData[0] / kMaxBrightness) * 100).toFixed(2)}%`
  ].join('\n');

/** Draws the brightness of every frame as one shape. */
function BrightnessGraph({ data }: { data: number[] }) {
  const path = data.map((value, x) => `V${kMaxBrightness - value}H${x + 1}`).join('');
  return (
    <svg
      className="size-full rounded-sm"
      viewBox={`0 0 ${data.length} ${kMaxBrightness}`}
      preserveAspectRatio="none"
    >
      <path fill="#f3f3f5" d={`M0 ${kMaxBrightness}${path}V${kMaxBrightness}Z`} />
    </svg>
  );
}

type Props = { block: GlyphBlock; rowIndex: number; group?: Group };

export const TimelineBlock = memo(function TimelineBlock({ block, rowIndex, group }: Props) {
  // Segments that differ are shown as a faint outline, which has no length to change.
  const isWhole = !group || group.isWhole;
  const members = group?.members ?? [block];
  const zoom = useAppStore((state) => state.zoom);
  const showGraph = useAppStore((state) => state.settings.showHeavyUi);
  const height = useAppStore((state) => state.settings.timelineRowHeight);
  const { bindMove, bindResize } = useBlockGestures(block, members);
  const width = (block.durationMilis / 1000) * zoom;

  const onClick = (e: React.MouseEvent) => {
    const { setSelected, settings } = useAppStore.getState();
    const isToggle = e.shiftKey || e.ctrlKey || e.metaKey || settings.isMultiSelectActive;
    setSelected(members, !isToggle || !block.isSelected, isToggle);
  };

  const handle = (edge: 'start' | 'end') => (
    <div
      {...bindResize(edge)}
      data-trim-handler={edge}
      className={cn(
        'absolute inset-y-1 w-2 cursor-ew-resize touch-none rounded-xs bg-signal opacity-0 group-hover:opacity-100',
        edge === 'start' ? '-left-0.5' : '-right-0.5',
        block.isSelected && 'opacity-100'
      )}
    />
  );

  return (
    <div
      data-block-id={block.id}
      data-zone={block.glyphId}
      className={cn('group absolute', height <= 30 ? 'py-px' : 'py-0.5')}
      style={{
        left: (block.startTimeMilis / 1000) * zoom,
        top: rowIndex * height,
        width,
        height
      }}
    >
      <div
        {...bindMove()}
        data-selected-block={block.isSelected}
        data-drag-handler="true"
        data-whole={isWhole}
        title={
          isWhole
            ? describe(block, members, group ? describeGroup(group) : kBlockHint)
            : describeGroup(group)
        }
        onClick={onClick}
        onDoubleClick={() => !isWhole && useAppStore.getState().toggleLight(block.glyphId)}
        className={cn(
          'size-full cursor-grab touch-none rounded-sm transition-shadow duration-200 hover:shadow-[0_0_8px_#ffffff80] active:cursor-grabbing',
          !isWhole && 'border border-dashed border-muted-foreground bg-line-strong/30 *:opacity-35',
          isWhole && (showGraph ? 'bg-line-strong' : 'bg-foreground'),
          block.isSelected && 'outline-2 outline-solid outline-signal'
        )}
      >
        {showGraph && <BrightnessGraph data={block.effectData} />}
      </div>
      {isWhole && width >= kTwoHandlesWidth && handle('start')}
      {isWhole && handle('end')}
    </div>
  );
});
