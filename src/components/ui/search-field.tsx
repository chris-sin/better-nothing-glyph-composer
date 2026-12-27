import { Search, X } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

type Props = Omit<ComponentProps<'input'>, 'value' | 'onChange'> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

export function SearchField({ label, value, onChange, className, ...props }: Props) {
  return (
    <div
      className={cn(
        'flex h-8.5 min-w-54 flex-1 items-center gap-2.5 rounded-full border bg-surface px-3.5 focus-within:border-muted-foreground',
        className
      )}
    >
      <Search className="size-3.5 shrink-0 text-muted-foreground" />
      <input
        type="text"
        inputMode="search"
        autoComplete="off"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={({ target }) => onChange(target.value)}
        className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground max-sm:text-base"
        {...props}
      />
      {value && (
        <button type="button" aria-label="Clear search" onClick={() => onChange('')}>
          <X className="size-3.5 text-muted-foreground hover:text-foreground" />
        </button>
      )}
    </div>
  );
}
