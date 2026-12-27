import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ControlButtonProps extends ComponentProps<typeof Button> {
  /** Name for screen readers. */
  label: string;
}

/** The small outlined button used throughout the Phone (3) editor. */
export default function ControlButton({ label, className, ...props }: ControlButtonProps) {
  return (
    <Button
      variant="outline"
      size="sm"
      aria-label={label}
      title={label}
      className={cn(
        'border-white/20 text-white hover:bg-white/10 hover:border-white/40 focus:ring-2 focus:ring-white/40 focus:outline-hidden active:scale-95 transition-all duration-200 button-hover rounded-xl disabled:cursor-not-allowed',
        className
      )}
      {...props}
    />
  );
}
