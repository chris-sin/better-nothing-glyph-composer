import { useDrag } from '@use-gesture/react';
import { GripHorizontal, PanelTop } from 'lucide-react';
import { type ReactNode, useRef, useState } from 'react';
import { clamp } from '@/lib/math';

const kMinHeight = 200;
const kBarHeight = 28;

type Props = {
  onDock: () => void;
  /** Width by height of what is inside. */
  aspect?: number;
  children: ReactNode;
};

/**
 * A small window for the phone, over the panel below. The grip moves it and the corner resizes it.
 * It is placed from the bottom right, so that it stays in view when the page changes size.
 */
export function FloatingPhone({ onDock, aspect = 0.52, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [{ right, bottom, height }, setPlace] = useState({ right: 16, bottom: 16, height: 340 });
  const width = (height - kBarHeight) * aspect;

  const getSpace = () => {
    const { clientWidth, clientHeight } = ref.current?.offsetParent ?? document.documentElement;
    return { width: clientWidth, height: clientHeight };
  };

  const bindMove = useDrag(({ movement: [x, y], first, memo }) => {
    const start = first ? { right, bottom } : memo;
    const space = getSpace();
    setPlace({
      height,
      right: clamp(start.right - x, 0, Math.max(0, space.width - width)),
      bottom: clamp(start.bottom - y, 0, Math.max(0, space.height - height))
    });
    return start;
  });

  const bindResize = useDrag(({ movement: [x, y], first, memo }) => {
    const start: number = first ? height : memo;
    const space = getSpace();
    const max = Math.min(space.height - bottom, (space.width - right) / aspect + kBarHeight);
    // Follows whichever direction was dragged further.
    const wish = start + Math.max(-y, -x / aspect);
    setPlace({ right, bottom, height: clamp(wish, kMinHeight, Math.max(kMinHeight, max)) });
    return start;
  });

  return (
    <div
      ref={ref}
      data-tour="phone-window"
      role="group"
      aria-label="Floating phone"
      className="absolute z-25 flex flex-col overflow-hidden rounded-2xl border border-line-strong bg-background/90 backdrop-blur-sm max-lg:fixed"
      style={{
        width,
        height,
        maxHeight: '100%',
        right: `clamp(0px, ${right}px, 100% - ${width}px)`,
        bottom: `clamp(0px, ${bottom}px, 100% - ${height}px)`
      }}
    >
      <div className="flex shrink-0 items-center border-b" style={{ height: kBarHeight }}>
        <div
          {...bindResize()}
          title="Drag to resize"
          aria-hidden
          className="size-7 shrink-0 cursor-nwse-resize touch-none p-1.5 text-muted-foreground hover:text-foreground"
        >
          <span className="block size-2.5 rounded-tl-sm border-l-2 border-t-2 border-current" />
        </div>
        <div
          {...bindMove()}
          title="Drag to move"
          aria-hidden
          className="flex h-full flex-1 cursor-grab touch-none items-center justify-center text-muted-foreground hover:text-foreground active:cursor-grabbing"
        >
          <GripHorizontal className="size-4" />
        </div>
        <button
          type="button"
          title="Put the phone back at the top"
          aria-label="Dock the phone"
          onClick={onDock}
          className="flex size-7 shrink-0 items-center justify-center text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        >
          <PanelTop className="size-3.5" />
        </button>
      </div>
      <div className="min-h-0 flex-1 p-1.5">{children}</div>
    </div>
  );
}
