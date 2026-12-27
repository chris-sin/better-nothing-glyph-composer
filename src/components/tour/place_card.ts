import { clamp } from '@/lib/math';

export type Box = { left: number; top: number; width: number; height: number };
type Size = { width: number; height: number };

const kGap = 16;
const kMargin = 12;

/** `target` with some space around it, but never beyond the edges of the screen. */
export function getRing(target: Box, screen: Size, space = 6): Box {
  const left = clamp(target.left - space, 4, screen.width - 4);
  const top = clamp(target.top - space, 4, screen.height - 4);
  const right = clamp(target.left + target.width + space, left, screen.width - 4);
  const bottom = clamp(target.top + target.height + space, top, screen.height - 4);
  return { left, top, width: right - left, height: bottom - top };
}

/** Where the card goes: beside the ring where there is room, or else over its lower part. */
export function placeCard(ring: Box | null, card: Size, screen: Size) {
  const middle = {
    left: (screen.width - card.width) / 2,
    top: (screen.height - card.height) / 2
  };
  if (!ring) return middle;

  const x = ring.left + (ring.width - card.width) / 2;
  const y = ring.top + (ring.height - card.height) / 2;
  const maxLeft = screen.width - card.width - kMargin;
  const maxTop = screen.height - card.height - kMargin;
  const isInside = (value: number, max: number) => value >= kMargin && value <= max;

  const below = ring.top + ring.height + kGap;
  const above = ring.top - card.height - kGap;
  const before = ring.left - card.width - kGap;
  const after = ring.left + ring.width + kGap;

  const left = clamp(x, kMargin, Math.max(kMargin, maxLeft));
  const top = clamp(y, kMargin, Math.max(kMargin, maxTop));
  if (isInside(below, maxTop)) return { left, top: below };
  if (isInside(above, maxTop)) return { left, top: above };
  if (isInside(before, maxLeft)) return { left: before, top };
  if (isInside(after, maxLeft)) return { left: after, top };
  return { left, top: Math.max(kMargin, maxTop) };
}
