import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Popover } from 'radix-ui';
import { type KeyboardEvent, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { IconButton } from './icon-button';
import { PickerList, type PickerOption } from './picker-list';

type Props<T extends string> = {
  /** What is picked, such as "Phone". */
  label: string;
  value: T;
  options: PickerOption<T>[];
  onChange: (value: T) => void;
  /** Also shows the detail of the picked option, below its name. */
  showsDetail?: boolean;
  className?: string;
};

/** One choice out of many: arrows to the one before and after it, and a list with a search. */
export function Picker<T extends string>(props: Props<T>) {
  const { label, value, options, onChange, showsDetail, className } = props;
  const [isOpen, setIsOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const index = options.findIndex((option) => option.value === value);
  const picked = options[index];
  const name = label.toLowerCase();

  /** Goes round at both ends. */
  const flip = (by: number) =>
    onChange(options[(index + by + options.length) % options.length].value);
  const onKeyDown = (e: KeyboardEvent) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!by) return;
    e.preventDefault();
    flip(by);
  };

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Anchor asChild>
        <div
          role="group"
          aria-label={label}
          className={cn('flex items-center gap-1 rounded-xl border bg-surface p-1', className)}
        >
          <IconButton title={`Previous ${name}`} Icon={ChevronLeft} onClick={() => flip(-1)} />
          <Popover.Trigger
            title={`Choose from all ${options.length}`}
            aria-label={`${label}: ${picked?.label}`}
            onKeyDown={onKeyDown}
            className="min-h-8.5 min-w-0 flex-1 rounded-lg px-2 py-0.5 text-center outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent"
          >
            <span className="flex items-center justify-center gap-1.5 text-[13px] font-semibold">
              <span className="truncate">{picked?.label}</span>
              <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
            </span>
            {showsDetail && picked?.detail && (
              <span className="block truncate text-xs text-muted-foreground" title={picked.detail}>
                {picked.detail}
              </span>
            )}
          </Popover.Trigger>
          <IconButton title={`Next ${name}`} Icon={ChevronRight} onClick={() => flip(1)} />
        </div>
      </Popover.Anchor>
      <Popover.Portal>
        <Popover.Content
          aria-label={`Choose a ${name}`}
          sideOffset={6}
          collisionPadding={8}
          onOpenAutoFocus={(e) => {
            // Typing is for later on touch screens: the keyboard would cover the list.
            if (!matchMedia('(pointer: coarse)').matches) return;
            e.preventDefault();
            listRef.current?.focus();
          }}
          className="z-50 flex max-h-[min(22rem,var(--radix-popover-content-available-height,22rem))] w-(--radix-popover-trigger-width) min-w-60 flex-col rounded-xl border bg-popover text-popover-foreground outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0"
        >
          <PickerList
            {...{ label, value, options, listRef }}
            onPick={(next) => {
              setIsOpen(false);
              if (next !== value) onChange(next);
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
