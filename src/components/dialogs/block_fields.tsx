import { type ReactNode, useId } from 'react';
import { Label } from '@/components/ui/label';
import { NumberInput } from '@/components/ui/number-input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { kMinBlockDuration } from '@/lib/blocks';
import { fromPercent, toPercent } from '@/lib/consts';
import { kEffectNames } from '@/lib/effects';

type FieldProps<T> = { value: T; onChange: (value: number) => void };

function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-base font-medium">
        {label}
      </Label>
      {children(id)}
    </div>
  );
}

type NumberFieldProps = FieldProps<number | undefined> & {
  label: string;
  min: number;
  max: number;
};

export function NumberField({ label, value, min, max, onChange }: NumberFieldProps) {
  return (
    <Field label={label}>
      {(id) => (
        <NumberInput id={id} name={label} {...{ value, min, max }} onValueChange={onChange} />
      )}
    </Field>
  );
}

export function DurationField({
  audioDuration,
  ...props
}: FieldProps<number | undefined> & { audioDuration: number }) {
  return (
    <NumberField
      label="Glyph Duration (ms)"
      min={kMinBlockDuration}
      max={Math.floor(audioDuration)}
      {...props}
    />
  );
}

/** Edits a 0–4095 brightness as a percentage. */
export function BrightnessField({ value, onChange }: FieldProps<number | undefined>) {
  return (
    <NumberField
      label="Glyph Brightness (%)"
      min={1}
      max={100}
      value={value === undefined ? undefined : toPercent(value)}
      onChange={(percent) => onChange(fromPercent(percent))}
    />
  );
}

type SelectFieldProps = {
  label: string;
  hint: string;
  value?: string;
  options: [value: string, name: string][];
  onChange: (value: string) => void;
};

export function SelectField({ label, hint, value, options, onChange }: SelectFieldProps) {
  return (
    <Field label={label}>
      {(id) => (
        <Select value={value} onValueChange={onChange}>
          <SelectTrigger id={id} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>{hint}</SelectLabel>
              {options.map(([value, name]) => (
                <SelectItem key={value} value={value}>
                  {name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      )}
    </Field>
  );
}

export function EffectField({ value, onChange }: FieldProps<number | undefined>) {
  return (
    <SelectField
      label="Glyph Effect"
      hint="Choose Effects"
      value={value?.toString()}
      options={Object.entries(kEffectNames)}
      onChange={(id) => onChange(+id)}
    />
  );
}
