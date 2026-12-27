import { Dialog } from 'radix-ui';
import { type KeyboardEvent, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { useFrame } from '@/hooks/use_frame';
import { cn } from '@/lib/utils';
import { type Box, getRing, placeCard } from './place_card';
import type { TourStep } from './steps';
import { startFirstTour, useTour } from './use_tour';

const findTarget = (name?: string) =>
  name ? document.querySelector(`[data-tour="${name}"]`) : null;

const place = (element: HTMLElement | null, box: Partial<Box>) => {
  if (!element) return;
  for (const [side, value] of Object.entries(box)) {
    element.style.setProperty(side, `${Math.round(value)}px`);
  }
};

/** Tall things go to the top, which leaves room for the card below. */
function scrollTo(element: Element) {
  const isTall = element.getBoundingClientRect().height > window.innerHeight / 3;
  element.scrollTop = 0;
  element.scrollIntoView({ block: isTall ? 'start' : 'center' });
}

/** Circles one part of the page at a time and says what it is for. Opens on the first visit. */
export function Tour() {
  const step = useTour((state) => state.step);
  useEffect(startFirstTour, []);
  return step === null ? null : <TourOverlay step={step} />;
}

function Tips({ tips }: Pick<TourStep, 'tips'>) {
  if (!tips) return null;
  return (
    <dl className="flex flex-col gap-1.5 text-xs leading-snug">
      {tips.map(({ what, does, isLargeOnly }) => (
        <div key={what} className={cn('flex gap-3', isLargeOnly && 'max-lg:hidden')}>
          <dt className="w-26 shrink-0 font-mono text-[11px] leading-4">{what}</dt>
          <dd className="text-muted-foreground">{does}</dd>
        </div>
      ))}
    </dl>
  );
}

function TourOverlay({ step }: { step: number }) {
  const steps = useTour((state) => state.steps);
  const isDemo = useTour((state) => state.demo !== null);
  const { goTo, close } = useTour.getState();
  const { target, face, title, text, demoText, tips } = steps[step];
  const ringRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const scrolledTo = useRef<Element>(null);
  const isFirst = step === 0;
  const isLast = step === steps.length - 1;

  // Every frame, because the page can scroll, resize or finish loading meanwhile.
  useFrame(() => {
    const card = cardRef.current;
    if (!card) return;
    const screen = { width: window.innerWidth, height: window.innerHeight };
    const element = findTarget(target);
    // Not when the step begins, because its tab may only open after that.
    if (element && element !== scrolledTo.current) scrollTo(element);
    scrolledTo.current = element;
    const found = element?.getBoundingClientRect();
    const ring = found ? getRing(found, screen) : null;
    const middle = { left: screen.width / 2, top: screen.height / 2, width: 0, height: 0 };
    place(ringRef.current, ring ?? middle);
    place(card, placeCard(ring, { width: card.offsetWidth, height: card.offsetHeight }, screen));
    card.style.opacity = '1';
  });

  const next = () => (isLast ? close() : goTo(step + 1));
  const back = () => !isFirst && goTo(step - 1);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' && !isLast) next();
    if (e.key === 'ArrowLeft') back();
  };

  // On the first step they appear in place instead of flying in.
  const moves = !isFirst && 'transition-all duration-300 motion-reduce:transition-none';

  return (
    <Dialog.Root open onOpenChange={close}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50" />
        {/* Its huge shadow darkens everything around the ring. */}
        <div
          ref={ringRef}
          data-testid="tour-ring"
          className={cn(
            'pointer-events-none fixed z-50 rounded-2xl shadow-[0_0_0_200vmax_rgb(0_0_0/0.72)]',
            target && 'border-2 border-signal',
            moves
          )}
        />
        <Dialog.Content
          ref={cardRef}
          onKeyDown={onKeyDown}
          onInteractOutside={(e) => e.preventDefault()}
          className={cn(
            'fixed z-50 opacity-0 flex w-90 max-w-[calc(100vw-1.5rem)] flex-col gap-3 rounded-2xl border border-line-strong bg-surface p-5 outline-none',
            moves
          )}
        >
          <div className="flex items-center justify-between font-mono text-xs text-muted-foreground">
            <span aria-hidden className="text-base text-foreground">
              {face}
            </span>
            {!isFirst && (
              <span>
                {step} / {steps.length - 1}
              </span>
            )}
          </div>
          <Dialog.Title className="text-base font-semibold">{title}</Dialog.Title>
          <Dialog.Description className="text-[13px] leading-relaxed text-muted-foreground">
            {isDemo && demoText && `${demoText} `}
            {text}
          </Dialog.Description>
          <Tips tips={tips} />
          <div className="mt-1 flex items-center justify-between">
            {isLast ? (
              <span />
            ) : (
              <Button variant="ghost" size="sm" className="-ml-3.5" onClick={close}>
                Skip
              </Button>
            )}
            <div className="flex gap-2">
              {!isFirst && (
                <Button variant="outline" size="sm" onClick={back}>
                  Back
                </Button>
              )}
              <Button key="next" size="sm" autoFocus onClick={next}>
                {isFirst ? 'Show me around' : isLast ? "Let's glow" : 'Next'}
              </Button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
