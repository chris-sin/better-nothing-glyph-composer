import { Button } from '@/components/ui/button';
import { getDevice, type ZoneButton } from '@/lib/devices';
import { session } from '@/lib/session';
import { useAppStore } from '@/store';
import { Section } from './section';
import { SettingsField } from './settings_field';
import { kNewBlockFields } from './settings_schema';

function AddButton({ zones, title }: { zones: ZoneButton; title: string }) {
  const hasAudio = useAppStore((state) => state.audioDuration > 0);
  const { fillZones, setHoveredZones } = useAppStore.getState();
  const { label, from, to } = zones;

  return (
    <Button
      variant="outline"
      size="sm"
      className="min-w-9.5 grow px-2 font-mono text-xs"
      title={title}
      disabled={!hasAudio}
      onMouseEnter={() => setHoveredZones([from, to])}
      onMouseLeave={() => setHoveredZones(null)}
      onClick={() => fillZones(from, to, session.audioPosition)}
    >
      {label}
    </Button>
  );
}

/** Adds blocks at the playhead, for one light or a whole area. */
export function AddSection() {
  const { zoneButtons, fills } = useAppStore((state) => getDevice(state.phoneModel));
  return (
    <Section title="Add blocks" meta="at the playhead">
      <div className="flex gap-1.5">
        {fills.map((fill) => (
          <AddButton key={fill.title} zones={fill} title={fill.title} />
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {zoneButtons.map((zones, i) => (
          <AddButton
            key={zones.label}
            zones={zones}
            title={`Add to light ${zones.label}${i < 9 ? ` (key ${i + 1})` : ''}`}
          />
        ))}
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Play along: hold keys 1 to {Math.min(9, zoneButtons.length)} while the song plays.
      </p>
      <div className="flex flex-col gap-1">
        {kNewBlockFields.map((field) => (
          <SettingsField key={field.label} field={field} />
        ))}
      </div>
    </Section>
  );
}
