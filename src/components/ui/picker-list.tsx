import { Check } from 'lucide-react';
import { Fragment, type KeyboardEvent, type RefObject, useEffect, useId, useState } from 'react';
import { clamp } from '@/lib/math';
import { matchesQuery } from '@/lib/search';
import { cn } from '@/lib/utils';
import { SearchField } from './search-field';

export type PickerOption<T extends string> = {
  value: T;
  label: string;
  /** A few more words, which the search also looks at. */
  detail?: string;
  /** Shown as a heading above the first option of each group. */
  group?: string;
};

type Props<T extends string> = {
  label: string;
  value: T;
  options: PickerOption<T>[];
  onPick: (value: T) => void;
  listRef: RefObject<HTMLDivElement | null>;
};

/** What opens from a `Picker`. The focus stays in the search while the arrow keys move the mark. */
export function PickerList<T extends string>(props: Props<T>) {
  const { label, value, options, onPick, listRef } = props;
  const id = useId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(() => options.findIndex((option) => option.value === value));
  const found = options.filter((option) =>
    matchesQuery(query, option.label, option.group ?? '', option.detail ?? '')
  );
  const idOf = (index: number) => `${id}-${index}`;

  useEffect(() => {
    const list = listRef.current;
    const marked = list?.querySelector<HTMLElement>('[data-active=true]');
    if (!list || !marked) return;
    // Not `scrollIntoView`, which could scroll the page as well.
    const { offsetTop: top, offsetHeight: height } = marked;
    const lowest = top + height - list.clientHeight;
    list.scrollTop = clamp(list.scrollTop, lowest, Math.max(top, lowest));
  }, [active, query, listRef]);

  const onKeyDown = (e: KeyboardEvent) => {
    const by = { ArrowUp: -1, ArrowDown: 1, PageUp: -8, PageDown: 8 }[e.key];
    if (by) setActive(clamp(active + by, 0, found.length - 1));
    else if (e.key === 'Enter' && found[active]) onPick(found[active].value);
    else return;
    e.preventDefault();
  };
  const combobox = {
    role: 'combobox',
    'aria-expanded': true,
    'aria-controls': id,
    'aria-activedescendant': found[active] && idOf(active)
  };

  return (
    <>
      <div className="border-b p-2">
        <SearchField
          label={`Search ${label.toLowerCase()}s`}
          value={query}
          onChange={(next) => {
            setQuery(next);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          {...combobox}
        />
      </div>
      <div
        ref={listRef}
        id={id}
        role="listbox"
        aria-label={label}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="relative min-h-0 overflow-y-auto overscroll-contain p-1 outline-none"
      >
        {found.map((option, index) => (
          <Fragment key={option.value}>
            {option.group && option.group !== found[index - 1]?.group && (
              <p className="px-3 pb-1 pt-2 text-[11px] text-muted-foreground" aria-hidden>
                {option.group}
              </p>
            )}
            <div
              id={idOf(index)}
              role="option"
              aria-label={option.label}
              aria-selected={option.value === value}
              data-active={index === active}
              onPointerMove={() => setActive(index)}
              onClick={() => onPick(option.value)}
              className={cn(
                'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 max-sm:py-2.5',
                index === active && 'bg-accent'
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium">{option.label}</span>
                {option.detail && (
                  <span className="block truncate text-xs text-muted-foreground">
                    {option.detail}
                  </span>
                )}
              </span>
              {option.value === value && <Check className="size-4 shrink-0" />}
            </div>
          </Fragment>
        ))}
        {found.length === 0 && (
          <p className="px-3 py-6 text-center text-[13px] text-muted-foreground">
            Nothing matches “{query.trim()}”.
          </p>
        )}
      </div>
    </>
  );
}
