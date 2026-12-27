import type { ComponentProps } from 'react';
import { formatTenths } from '@/lib/time';
import type { Range } from '@/lib/trim';
import { cn } from '@/lib/utils';

type Props = ComponentProps<'div'> & {
  part: 'start' | 'end';
  range: Range;
  duration: number;
};

/** An end of the chosen part. It sits outside of it, so that it never covers the sound. */
export function TrimGrip({ part, range, duration, ...props }: Props) {
  const isStart = part === 'start';
  return (
    <div
      {...props}
      role="slider"
      tabIndex={0}
      aria-label={isStart ? 'Start' : 'End'}
      aria-valuemin={0}
      aria-valuemax={duration}
      aria-valuenow={range[part]}
      aria-valuetext={formatTenths(range[part])}
      style={{ left: `${(range[part] / duration) * 100}%` }}
      className={cn(
        // The invisible edge makes it easier to hit with a finger.
        'absolute inset-y-0 flex w-4 cursor-ew-resize touch-none items-center justify-center bg-foreground outline-none before:absolute before:inset-y-0 before:w-9 hover:bg-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
        isStart ? '-translate-x-full rounded-l-lg before:right-0' : 'rounded-r-lg before:left-0'
      )}
    >
      <span className="h-6 w-0.5 rounded-full bg-background/60" />
    </div>
  );
}
