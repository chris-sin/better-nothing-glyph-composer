import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

type Props = {
  title: ReactNode;
  description: ReactNode;
  isWide?: boolean;
  children?: ReactNode;
  /** Buttons shown next to Cancel. */
  actions: ReactNode;
};

export function DialogShell({ title, description, isWide, children, actions }: Props) {
  return (
    <DialogContent
      className={cn(
        isWide
          ? 'sm:max-w-[700px] md:max-w-[800px] lg:max-w-[900px]'
          : 'sm:max-w-[500px] md:max-w-[600px] lg:max-w-[700px]'
      )}
      showCloseButton={false}
    >
      <DialogHeader className="gap-3">
        <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
        <DialogDescription className="text-sm leading-relaxed">{description}</DialogDescription>
      </DialogHeader>
      {children}
      <DialogFooter className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:gap-5">
        <DialogClose asChild>
          <Button variant="outline" className="w-full sm:w-auto">
            Cancel
          </Button>
        </DialogClose>
        {actions}
      </DialogFooter>
    </DialogContent>
  );
}
