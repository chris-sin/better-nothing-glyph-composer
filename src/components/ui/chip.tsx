import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** A rounded option. Filled while `aria-pressed`. */
export default function Chip({ className, ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={cn(
        'shrink-0 rounded-full border border-white/20 px-3 py-1.5 text-xs text-white/90 outline-none transition-colors hover:border-white/50 focus-visible:border-white aria-pressed:border-white aria-pressed:bg-white aria-pressed:text-black',
        className
      )}
      {...props}
    />
  );
}
