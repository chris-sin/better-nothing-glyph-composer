import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';

type Props = { id: string; label: string; hint?: string; children: ReactNode };

/** Look of the number fields in the side panel. */
export const kNumberClass = 'h-8 w-20 px-2 text-right font-mono text-xs';

/** A name on the left and its control on the right. */
export function FieldRow({ id, label, hint, children }: Props) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-4">
      <Label htmlFor={id} className="cursor-pointer text-[13px] font-normal" title={hint}>
        {label}
      </Label>
      {children}
    </div>
  );
}
