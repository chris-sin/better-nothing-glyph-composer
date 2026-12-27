import type { CSSProperties, ReactNode } from 'react';
import { ConfirmDialog } from '@/components/dialogs/confirm_dialog';
import { Toaster } from '@/components/ui/sonner';
import { useFileDrop } from '@/hooks/use_file_drop';
import { useLeaveWarning } from '@/hooks/use_leave_warning';
import { ConverterStatus } from './converter_status';

type Props = {
  topBar: ReactNode;
  /** The side panel. */
  rail: ReactNode;
  /** The phone, and what is below it. */
  children: ReactNode;
  onDropFile: (file: File) => void;
  /** Whether leaving the page would lose something. */
  hasWork: boolean;
};

/** What both editors look like: a bar, the phone above its controls, and a panel on the right. */
export function EditorShell({ topBar, rail, children, onDropFile, hasWork }: Props) {
  const isDragging = useFileDrop(onDropFile);
  useLeaveWarning(hasWork);

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      {/* Below the top bar, which has two rows on small screens, so that the phone can be changed. */}
      <Toaster
        visibleToasts={2}
        position="top-center"
        offset={70}
        mobileOffset={{ top: 116 }}
        duration={700}
      />
      {topBar}
      <ConverterStatus />
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <main
          className="relative flex min-w-0 flex-1 flex-col"
          style={{ '--panel-height': '40%' } as CSSProperties}
        >
          {children}
        </main>
        {rail}
      </div>
      {isDragging && (
        <div className="pointer-events-none fixed inset-3 z-50 flex items-center justify-center rounded-2xl border-2 border-dashed border-signal bg-background/80 text-xl font-semibold">
          Drop it anywhere
        </div>
      )}
      <ConfirmDialog />
    </div>
  );
}
