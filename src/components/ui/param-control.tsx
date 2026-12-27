import { useId } from 'react';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import type { EffectParam } from '@/lib/params';
import Chip from './chip';
import LabeledSlider from './labeled-slider';

/** Longer lists would push the other settings away. */
const MAX_CHIPS = 8;

interface ParamControlProps {
  param: EffectParam;
  value: number;
  onChange: (value: number) => void;
}

/** A switch, chips, a list or a slider, whichever suits the setting. */
export default function ParamControl({ param, value, onChange }: ParamControlProps) {
  const id = useId();
  const { label, options, isSwitch, initial, min, max, step, format } = param;

  if (options && options.length <= MAX_CHIPS) {
    return (
      <div role="group" aria-label={label} className="flex flex-col gap-2">
        <span className="text-sm">{label}</span>
        <div className="flex flex-wrap gap-2">
          {options.map((option, index) => (
            <Chip key={option} aria-pressed={index === value} onClick={() => onChange(index)}>
              {option}
            </Chip>
          ))}
        </div>
      </div>
    );
  }
  if (!options && !isSwitch) {
    return <LabeledSlider {...{ label, value, initial, min, max, step, format, onChange }} />;
  }
  return (
    <div className="flex items-center justify-between gap-4">
      <Label htmlFor={id} className="font-normal">
        {label}
      </Label>
      {options ? (
        <Select value={String(value)} onValueChange={(next) => onChange(Number(next))}>
          <SelectTrigger
            id={id}
            className="h-9 w-36 rounded-full border-white/20 bg-transparent px-4"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {options.map((option, index) => (
              <SelectItem key={option} value={String(index)}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <Switch
          id={id}
          checked={value > 0}
          onCheckedChange={(checked) => onChange(Number(checked))}
        />
      )}
    </div>
  );
}
