import { useDrag } from '@use-gesture/react';
import { type KeyboardEvent, useRef, useState } from 'react';
import { clamp } from '@/lib/math';

const kKeySteps: Record<string, number> = { ArrowUp: 5, ArrowDown: -5 };
const kInitialShare = 40;

type Props = { isHidden: boolean; label: string };

/** Divides the height between the phone and the panel below it. Only on large screens. */
export function ResizeHandle({ isHidden, label }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [share, setShare] = useState(kInitialShare);

  const resize = (next: number) => {
    const allowed = clamp(next, 20, 75);
    setShare(allowed);
    ref.current?.parentElement?.style.setProperty('--panel-height', `${allowed}%`);
  };

  // The arrow keys are handled below, in larger steps.
  const bind = useDrag(
    ({ movement: [, y], first, memo }) => {
      const start: number = first ? share : memo;
      resize(start - (y / ref.current!.parentElement!.clientHeight) * 100);
      return start;
    },
    { pointer: { keys: false } }
  );

  const onKeyDown = (e: KeyboardEvent) => {
    const step = kKeySteps[e.key];
    if (!step) return;
    e.preventDefault();
    resize(share + step);
  };

  return (
    <div
      {...bind()}
      ref={ref}
      role="separator"
      aria-orientation="horizontal"
      aria-label={label}
      aria-valuenow={Math.round(share)}
      tabIndex={0}
      hidden={isHidden}
      title="Drag to share the height differently. Double-click to reset."
      className="group flex h-4 [[hidden]]:hidden shrink-0 cursor-row-resize touch-none items-center justify-center border-y bg-surface outline-none transition-colors hover:bg-line-strong focus-visible:bg-line-strong active:bg-line-strong max-lg:hidden"
      onDoubleClick={() => resize(kInitialShare)}
      onKeyDown={onKeyDown}
    >
      <span className="h-1 w-14 rounded-full bg-muted-foreground transition-all group-hover:w-20 group-hover:bg-foreground group-focus-visible:bg-foreground group-active:w-20 group-active:bg-foreground" />
    </div>
  );
}
