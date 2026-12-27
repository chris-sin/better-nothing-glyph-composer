import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { kMaxBrightness } from '@/lib/consts';
import { getDevice } from '@/lib/devices';
import type { GlyphPattern } from '@/lib/glyph_model';
import { session } from '@/lib/session';
import { useAppStore } from '@/store';
import {
  BrightnessField,
  DurationField,
  EffectField,
  NumberField,
  SelectField
} from './block_fields';
import { DialogShell } from './dialog_shell';

export function GenerateDialog({ onDone }: { onDone: () => void }) {
  const audioDuration = Math.floor(useAppStore((state) => state.audioDuration));
  const zoneIds = useAppStore((state) => getDevice(state.phoneModel).zoneIds);
  const [pattern, setPattern] = useState<GlyphPattern>(() => {
    const start = Math.round(session.audioPosition);
    return {
      zone: 0,
      start,
      end: Math.min(start + 5000, audioDuration),
      duration: 500,
      gap: 500,
      brightness: kMaxBrightness,
      effectId: 0
    };
  });
  const change =
    <Key extends keyof GlyphPattern>(key: Key) =>
    (value: GlyphPattern[Key]) =>
      setPattern((previous) => ({ ...previous, [key]: value }));

  const generate = () => {
    useAppStore.getState().generateBlocks(pattern);
    onDone();
  };

  const zones = zoneIds.map((name, zone): [string, string] => [`${zone}`, name]);

  return (
    <DialogShell
      title="Generate Glyph Blocks"
      description="Generate Glyphs with the following parameters. The default values produce a metronome with a 1 second interval for 5 seconds: a 500ms glyph block followed by a 500ms gap, repeated until the end time."
      actions={
        <Button onClick={generate} className="w-full sm:w-auto">
          Generate
        </Button>
      }
    >
      <div className="grid max-h-[60vh] grid-cols-1 items-center gap-x-4 gap-y-8 overflow-y-auto py-6 pr-2 sm:grid-cols-2">
        <NumberField
          label="Start From (ms)"
          min={0}
          max={audioDuration}
          value={pattern.start}
          onChange={change('start')}
        />
        <NumberField
          label="Generate Till (ms)"
          min={0}
          max={audioDuration}
          value={pattern.end}
          onChange={change('end')}
        />
        <DurationField
          audioDuration={audioDuration}
          value={pattern.duration}
          onChange={change('duration')}
        />
        <BrightnessField value={pattern.brightness} onChange={change('brightness')} />
        <NumberField
          label="Glyph Gap (ms)"
          min={20}
          max={audioDuration}
          value={pattern.gap}
          onChange={change('gap')}
        />
        <SelectField
          label="Glyph Zone"
          hint="Choose Glyph Zone"
          value={`${pattern.zone}`}
          options={[['all', 'All'], ...zones]}
          onChange={(zone) => change('zone')(zone === 'all' ? 'all' : +zone)}
        />
        <EffectField value={pattern.effectId} onChange={change('effectId')} />
      </div>
    </DialogShell>
  );
}
