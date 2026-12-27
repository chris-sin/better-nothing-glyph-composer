import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

type Props = Omit<ComponentProps<'button'>, 'children'> & {
  title: string;
  Icon: LucideIcon;
  /** Read out instead of the title. */
  label?: string;
};

export function IconButton({ title, label = title, Icon, className, ...props }: Props) {
  return (
    <button
      type="button"
      title={title}
      aria-label={label}
      className={cn(
        'inline-flex size-8.5 shrink-0 items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground aria-pressed:bg-foreground aria-pressed:text-background focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35',
        className
      )}
      {...props}
    >
      <Icon className="size-4" />
    </button>
  );
}
