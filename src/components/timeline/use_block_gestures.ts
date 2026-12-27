import { useDrag } from '@use-gesture/react';
import { useEffect, useRef } from 'react';
import { blockEnd } from '@/lib/blocks';
import type { GlyphBlock, GlyphStore } from '@/lib/glyph_model';
import { session } from '@/lib/session';
import { beatStep, findSnap, getSnapPoints, type SnapTargets } from '@/lib/snap';
import { endGesture, startGesture, useAppStore } from '@/store';

/** How close to a line, in pixels, a dragged edge is pulled in. */
const kSnapPixels = 8;

type Drag = {
  /** The blocks as they were before the drag. */
  origin: GlyphStore;
  /** Edges of the dragged block that can line up with something. */
  times: number[];
  targets: SnapTargets;
};

/** The beat lines on screen, or undefined while they are hidden. */
function getBeats(): SnapTargets['beats'] {
  const { zoom, settings } = useAppStore.getState();
  const { bpm, beatOffset, hasBeatGrid } = settings;
  return hasBeatGrid ? { step: beatStep(bpm, zoom), offset: beatOffset } : undefined;
}

const getReach = () => (kSnapPixels / useAppStore.getState().zoom) * 1000;

/** Moves a time to the beat line it is close to, if there is one. */
export function snapToBeat(time: number): number {
  if (!useAppStore.getState().settings.isSnapOn) return time;
  const found = findSnap([time], {
    points: new Float64Array(),
    beats: getBeats(),
    reach: getReach()
  });
  return time + (found?.by ?? 0);
}

function beginDrag(block: GlyphBlock, members: GlyphBlock[], times: number[]): Drag {
  if (!block.isSelected) useAppStore.getState().setSelected(members, true);
  const { items, audioDuration } = useAppStore.getState();
  startGesture();
  return {
    origin: items,
    times,
    targets: {
      points: getSnapPoints(items, session.audioPosition, audioDuration),
      beats: getBeats(),
      reach: getReach()
    }
  };
}

function finishDrag() {
  endGesture();
  useAppStore.setState({ snapLine: null });
}

/** Adjusts `delta` so that the block lines up with something near it, and shows where. */
function snap(delta: number, { times, targets }: Drag, isFree: boolean): number {
  const isOn = useAppStore.getState().settings.isSnapOn && !isFree;
  const moved = times.map((time) => time + delta);
  const found = isOn ? findSnap(moved, targets) : undefined;
  useAppStore.setState({ snapLine: found?.at ?? null });
  return delta + (found?.by ?? 0);
}

const toMilis = (pixels: number) => (pixels * 1000) / useAppStore.getState().zoom;

/**
 * Dragging a block moves the selection; dragging either end changes its length. `members` are the
 * blocks it stands for.
 */
export function useBlockGestures(block: GlyphBlock, members = [block]) {
  const isDragging = useRef(false);

  // A block can disappear mid-drag, for example when it is deleted from the keyboard.
  useEffect(
    () => () => {
      if (isDragging.current) finishDrag();
    },
    []
  );

  const track = (isLast: boolean) => {
    isDragging.current = !isLast;
    if (isLast) finishDrag();
  };

  const bindMove = useDrag(
    ({ last, tap, movement: [mx, my], altKey, memo }) => {
      if (tap) return;
      const drag: Drag = memo ?? beginDrag(block, members, [block.startTimeMilis, blockEnd(block)]);
      const { settings, moveSelected } = useAppStore.getState();
      const rows = Math.round(my / settings.timelineRowHeight);
      moveSelected(snap(toMilis(mx), drag, altKey), rows, drag.origin);
      track(last);
      return drag;
    },
    { filterTaps: true }
  );

  const bindResize = useDrag(
    ({ last, args: [edge], movement: [mx], altKey, memo, event }) => {
      event.stopPropagation(); // The block itself must not move.
      const time = edge === 'start' ? block.startTimeMilis : blockEnd(block);
      const drag: Drag = memo ?? beginDrag(block, members, [time]);
      useAppStore.getState().resizeSelected(edge, snap(toMilis(mx), drag, altKey), drag.origin);
      track(last);
      return drag;
    },
    { filterTaps: true }
  );

  return { bindMove, bindResize };
}
