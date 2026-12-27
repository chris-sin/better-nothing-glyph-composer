import { NumberInput } from '@/components/ui/number-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { getSelected, kMinBlockDuration } from '@/lib/blocks';
import { fromPercent, toPercent } from '@/lib/consts';
import { kEffectNames } from '@/lib/effects';
import type { BlockChanges, GlyphBlock } from '@/lib/glyph_model';
import { useAppStore } from '@/store';
import { FieldRow, kNumberClass } from './field_row';
import { Section } from './section';

type NumberKey = Exclude<keyof BlockChanges, 'effectId'>;

/** The value that all blocks have, or undefined if they differ. */
function common(blocks: GlyphBlock[], key: keyof BlockChanges): number | undefined {
  const value = blocks[0][key];
  return blocks.every((block) => block[key] === value) ? value : undefined;
}

function Fields({ blocks }: { blocks: GlyphBlock[] }) {
  const end = useAppStore((state) => Math.floor(state.audioDuration));
  const { updateSelected } = useAppStore.getState();
  const effect = common(blocks, 'effectId');

  const numberField = (key: NumberKey, label: string, [min, max]: [number, number]) => {
    const isPercent = key === 'startingBrightness';
    const value = common(blocks, key);
    const shown = value === undefined || isPercent ? value && toPercent(value) : Math.round(value);
    return (
      <FieldRow id={`selected-${key}`} label={label}>
        <NumberInput
          id={`selected-${key}`}
          name={label}
          min={min}
          max={max}
          value={shown}
          placeholder="Mixed"
          isLazy
          onValueChange={(next) => updateSelected({ [key]: isPercent ? fromPercent(next) : next })}
          className={kNumberClass}
        />
      </FieldRow>
    );
  };

  return (
    <div className="flex flex-col gap-1">
      {numberField('startTimeMilis', 'Start (ms)', [0, end])}
      {numberField('durationMilis', 'Duration (ms)', [kMinBlockDuration, end])}
      {numberField('startingBrightness', 'Brightness (%)', [1, 100])}
      <FieldRow id="selected-effect" label="Effect">
        <Select
          value={effect !== undefined && effect in kEffectNames ? String(effect) : ''}
          onValueChange={(id) => updateSelected({ effectId: +id })}
        >
          <SelectTrigger id="selected-effect" className="h-8 w-44 text-xs">
            <SelectValue placeholder={effect === undefined ? 'Mixed' : 'Imported'} />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(kEffectNames).map(([id, name]) => (
              <SelectItem key={id} value={id}>
                {name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FieldRow>
    </div>
  );
}

/** Shows and changes the selected blocks. */
export function SelectionSection() {
  const items = useAppStore((state) => state.items);
  const blocks = getSelected(items);
  return (
    <Section title="Selected blocks" meta={blocks.length || 'none'}>
      {blocks.length > 0 ? (
        <Fields blocks={blocks} />
      ) : (
        <p className="text-[13px] text-muted-foreground">Click a block to change it here.</p>
      )}
    </Section>
  );
}
