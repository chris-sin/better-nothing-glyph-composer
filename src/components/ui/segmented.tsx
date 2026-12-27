import { ToggleGroup } from 'radix-ui';
import { cn } from '@/lib/utils';

type Props<T extends string> = {
  label: string;
  value: T;
  /** `name` is read out instead of the label. */
  options: { value: T; label: string; name?: string; title?: string; isDisabled?: boolean }[];
  onChange: (value: T) => void;
  isDisabled?: boolean;
  className?: string;
};

/** A row of choices of which exactly one is on. Without a fade, which would show two as on. */
export function Segmented<T extends string>(props: Props<T>) {
  const { label, value, options, onChange, isDisabled, className } = props;
  return (
    <ToggleGroup.Root
      type="single"
      aria-label={label}
      value={value}
      disabled={isDisabled}
      // Pressing the choice that is already on reports an empty value.
      onValueChange={(next) => next && onChange(next as T)}
      className={cn('flex gap-0.5 rounded-full border bg-surface p-0.75', className)}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          title={option.title}
          disabled={option.isDisabled}
          aria-label={option.name}
          className="flex-auto whitespace-nowrap rounded-full px-1.5 py-1 sm:px-2.5 font-mono text-[11px] font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45 data-[state=on]:bg-foreground data-[state=on]:font-semibold data-[state=on]:text-background"
        >
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
