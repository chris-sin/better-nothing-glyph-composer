import { PanelTop, PictureInPicture2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store';
import { FloatingPhone } from './floating_phone';

type Props = {
  title: string;
  facts: ReactNode[];
  note?: string;
  /** Buttons beside Float. */
  controls: ReactNode;
  /** Width by height of the floating window. */
  aspect?: number;
  /** The phone. */
  children: ReactNode;
};

/** The phone with a title above it, or floating in a small window over the panel below. */
export function StageFrame({ title, facts, note, controls, aspect, children }: Props) {
  const isFloating = useAppStore((state) => state.settings.isPhoneFloating);
  const { updateSettings } = useAppStore.getState();

  return (
    <>
      <section
        className={cn(
          'relative flex flex-col gap-3 px-4 py-3 sm:px-6',
          isFloating
            ? 'shrink-0'
            : 'min-h-0 flex-1 bg-radial from-white/3 to-transparent to-60% max-lg:h-[52dvh] max-lg:flex-none'
        )}
      >
        {/* Lies over the phone on large screens, so taps must go through the space in between. */}
        <div
          className={cn(
            'pointer-events-none z-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 *:pointer-events-auto',
            !isFloating && 'lg:absolute lg:inset-x-6 lg:top-4 lg:items-start'
          )}
        >
          <div className={cn('min-w-0 max-w-full', !isFloating && 'lg:max-w-[30%]')}>
            <p className="truncate text-lg font-semibold tracking-tight" title={title}>
              {title}
            </p>
            <p className="font-mono text-[11px] text-muted-foreground">
              {facts.map((fact, i) => (
                <span key={i}>
                  {i > 0 && ' · '}
                  {fact}
                </span>
              ))}
            </p>
            {note && <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{note}</p>}
          </div>
          <div
            className={cn(
              'flex flex-wrap items-center gap-2',
              !isFloating && 'lg:max-w-[34%] lg:items-start lg:justify-end'
            )}
          >
            {controls}
            <Button
              variant="outline"
              size="sm"
              title={
                isFloating
                  ? 'Put the phone back at the top'
                  : 'Show the phone in a small window, so that the panel below gets all the space'
              }
              onClick={() => updateSettings({ isPhoneFloating: !isFloating })}
            >
              {isFloating ? <PanelTop /> : <PictureInPicture2 />}
              {isFloating ? 'Dock' : 'Float'}
            </Button>
          </div>
        </div>
        {!isFloating && <div className="min-h-0 flex-1">{children}</div>}
      </section>
      {isFloating && (
        <FloatingPhone aspect={aspect} onDock={() => updateSettings({ isPhoneFloating: false })}>
          {children}
        </FloatingPhone>
      )}
    </>
  );
}
