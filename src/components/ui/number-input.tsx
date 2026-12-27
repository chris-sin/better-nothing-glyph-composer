import type * as React from 'react';
import { useEffect, useRef, useState } from 'react';
import { showError } from '@/lib/notify';
import { Input } from './input';

type Props = Omit<React.ComponentProps<'input'>, 'value' | 'onChange' | 'min' | 'max'> & {
  /** Used in the message for values out of range. */
  name: string;
  /** Undefined shows an empty field. */
  value: number | undefined;
  min: number;
  max: number;
  onValueChange: (value: number) => void;
  /** Waits until the field is left or Enter is pressed, instead of reporting while typing. */
  isLazy?: boolean;
};

/** Reports valid numbers only. Leaving the field restores the last valid one. */
export function NumberInput({ name, value, min, max, onValueChange, isLazy, ...props }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const [isValid, setIsValid] = useState(true);
  const shown = value === undefined ? '' : String(value);

  // The value can also change from elsewhere, but must not while someone is typing.
  useEffect(() => {
    if (ref.current && ref.current !== document.activeElement) ref.current.value = shown;
  }, [shown]);

  return (
    <Input
      {...props}
      ref={ref}
      type="number"
      min={min}
      max={max}
      defaultValue={shown}
      aria-invalid={!isValid}
      onChange={(e) => {
        const next = e.currentTarget.valueAsNumber;
        const isInRange = next >= min && next <= max;
        setIsValid(isInRange || Number.isNaN(next));
        if (isInRange && !isLazy) onValueChange(next);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
      }}
      onBlur={(e) => {
        if (!isValid) showError(`Invalid Value - ${name}`, `Should be between ${min} and ${max}`);
        const next = e.currentTarget.valueAsNumber;
        const hasChanged = isValid && !Number.isNaN(next) && String(next) !== shown;
        setIsValid(true);
        // Shows the old number again unless the new one is accepted.
        e.currentTarget.value = shown;
        if (isLazy && hasChanged) onValueChange(next);
      }}
    />
  );
}
