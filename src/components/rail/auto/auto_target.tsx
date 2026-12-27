import Chip from '@/components/ui/chip';
import { NumberInput } from '@/components/ui/number-input';
import { Segmented } from '@/components/ui/segmented';
import { Switch } from '@/components/ui/switch';
import { getDevice, getLedGroups } from '@/lib/devices';
import { session } from '@/lib/session';
import { useAppStore } from '@/store';
import { FieldRow, kNumberClass } from '../field_row';
import { Section } from '../section';
import { Button } from '@/components/ui/button';

/** The shortest part of a song to fill, in milliseconds. */
const kMinSpan = 100;

/** Which lights to fill. Those left out keep their blocks. */
function LightPicker() {
  const { skippedLights, splitsLights } = useAppStore((state) => state.auto);
  const phoneModel = useAppStore((state) => state.phoneModel);
  const { updateAuto, setHoveredZones } = useAppStore.getState();
  const groups = getLedGroups(phoneModel);
  const lights = getDevice(phoneModel).zoneButtons.slice(0, groups.length);

  const toggle = (light: number) =>
    updateAuto({
      skippedLights: skippedLights.includes(light)
        ? skippedLights.filter((other) => other !== light)
        : [...skippedLights, light]
    });
  const hasAll = skippedLights.length === 0;

  return (
    <>
      <div className="flex items-center justify-between">
        <span className="text-[13px]">Lights</span>
        <Button
          variant="ghost"
          size="sm"
          className="-mr-3 h-7 px-3 text-xs text-muted-foreground"
          onClick={() =>
            updateAuto({ skippedLights: hasAll ? lights.map(({ from }) => from) : [] })
          }
        >
          {hasAll ? 'Use none' : 'Use all'}
        </Button>
      </div>
      <div role="group" aria-label="Lights to use" className="flex flex-wrap gap-1.5">
        {lights.map(({ label, from, to }) => (
          <Chip
            key={from}
            aria-label={`Light ${label}`}
            aria-pressed={!skippedLights.includes(from)}
            className="min-w-9 border-border font-mono text-muted-foreground aria-pressed:border-foreground/50 aria-pressed:bg-accent aria-pressed:text-foreground"
            onMouseEnter={() => setHoveredZones([from, to])}
            onMouseLeave={() => setHoveredZones(null)}
            onClick={() => toggle(from)}
          >
            {label}
          </Chip>
        ))}
      </div>
      {groups.some((zones) => zones.length > 1) && (
        <FieldRow
          id="auto-split"
          label="Split long lights"
          hint="Uses every segment of a long light on its own"
        >
          <Switch
            id="auto-split"
            checked={splitsLights}
            onCheckedChange={(isOn) => updateAuto({ splitsLights: isOn })}
          />
        </FieldRow>
      )}
    </>
  );
}

/** Which part of the song to fill. */
function SpanPicker() {
  const span = useAppStore((state) => state.auto.span);
  const end = useAppStore((state) => Math.floor(state.audioDuration));
  const { updateAuto } = useAppStore.getState();

  const setEdge = (edge: 0 | 1, value: number) => {
    if (!span) return;
    const limits = [
      [0, span[1] - kMinSpan],
      [span[0] + kMinSpan, end]
    ][edge];
    const next: [number, number] = [...span];
    next[edge] = Math.round(Math.max(limits[0], Math.min(limits[1], value)));
    updateAuto({ span: next });
  };

  return (
    <>
      <Segmented
        label="Part of the song"
        value={span ? 'part' : 'all'}
        isDisabled={end < kMinSpan}
        options={[
          { value: 'all', label: 'Whole song' },
          { value: 'part', label: 'Only a part' }
        ]}
        onChange={(value) => updateAuto({ span: value === 'all' ? null : [0, end] })}
      />
      {span &&
        (['From (ms)', 'To (ms)'] as const).map((label, edge) => (
          <FieldRow key={label} id={`auto-span-${edge}`} label={label}>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="text-xs"
                aria-label={`${label}: use the playhead`}
                onClick={() => setEdge(edge as 0 | 1, session.audioPosition)}
              >
                Playhead
              </Button>
              <NumberInput
                id={`auto-span-${edge}`}
                name={label}
                min={0}
                max={end}
                isLazy
                value={span[edge]}
                onValueChange={(value) => setEdge(edge as 0 | 1, value)}
                className={kNumberClass}
              />
            </div>
          </FieldRow>
        ))}
    </>
  );
}

/** Where the light show goes. Everything else stays as it is. */
export function AutoTarget() {
  return (
    <Section title="Where" meta="the rest stays">
      <LightPicker />
      <SpanPicker />
    </Section>
  );
}
