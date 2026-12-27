import { NumberInput } from '@/components/ui/number-input';
import { Switch } from '@/components/ui/switch';
import { fromPercent, toPercent } from '@/lib/consts';
import { useAppStore } from '@/store';
import { FieldRow, kNumberClass } from './field_row';
import type { Field } from './settings_schema';

export function SettingsField({ field }: { field: Field }) {
  const settings = useAppStore((state) => state.settings);
  const { updateSettings } = useAppStore.getState();
  const id = `setting-${'switch' in field ? field.switch : field.number}`;

  return (
    <FieldRow id={id} label={field.label} hint={field.hint}>
      {'switch' in field ? (
        <Switch
          id={id}
          checked={settings[field.switch]}
          onCheckedChange={(isOn) => updateSettings({ [field.switch]: isOn })}
        />
      ) : (
        <NumberInput
          id={id}
          name={field.label}
          min={field.min}
          max={field.max}
          step={field.step ?? 1}
          value={field.isPercent ? toPercent(settings[field.number]) : settings[field.number]}
          onValueChange={(value) =>
            updateSettings({ [field.number]: field.isPercent ? fromPercent(value) : value })
          }
          className={kNumberClass}
        />
      )}
    </FieldRow>
  );
}
