/**
 * The rows of the timeline, by the numbers of the lights. The zones are in the order of the export,
 * which runs backwards on some phones, so rows and zones are not in the same order. A long light has one for each of its segments, or a single main row
 * while it is collapsed. That only changes what is shown: the segments always keep their blocks.
 */
import { blockEnd } from './blocks';
import { type DeviceId, getDevice, getLedGroups, getZoneName } from './devices';
import type { GlyphBlock, GlyphStore } from './glyph_model';
import { clamp } from './math';
import { msToFrame } from './time';

export type Row = {
  /** The zones it shows, first and last: more than one only for a main row. */
  from: number;
  to: number;
  /** Such as 4.1, or 4 for a main row. */
  name: string;
  /** First zone of the light it belongs to. */
  light: number;
  /** Whether it is the first row of its light. */
  startsLight: boolean;
};

/** Times come from adding up frames, so segments that match can differ by rounding. */
const kTolerance = 1;

export const isMainRow = (row: Row) => row.to > row.from;

/** Lights that have segments, by their first zone. */
export const getLongLights = (id: DeviceId): number[] =>
  getLedGroups(id)
    .filter((zones) => zones.length > 1)
    .map(([first]) => first);

/** Numbers of a name: 4 and 1 for 4.1. */
const numbersOf = (name: string) => name.split('.').map(Number);
const byName = (a: { name: string }, b: { name: string }) => {
  const [[lightA, partA = 0], [lightB, partB = 0]] = [numbersOf(a.name), numbersOf(b.name)];
  return lightA - lightB || partA - partB;
};

export const getRows = (id: DeviceId, collapsedLights: number[]): Row[] =>
  getLedGroups(id)
    .flatMap((zones) => {
      const [light] = zones;
      if (collapsedLights.includes(light)) {
        const to = zones.at(-1)!;
        return [{ from: light, to, name: getZoneName(id, light, to), light }];
      }
      const { zoneIds } = getDevice(id);
      return zones.map((zone) => ({ from: zone, to: zone, name: zoneIds[zone], light }));
    })
    .sort(byName)
    .map((row, i, all) => ({ ...row, startsLight: row.light !== all[i - 1]?.light }));

/** What is drawn as one block: a block, or in a main row all blocks that overlap. */
export type RowBlock = {
  /** Stays the same during a drag. */
  id: string;
  members: GlyphBlock[];
  start: number;
  end: number;
  /** Whether it is the same block on every segment. If not, it only shows that there is light. */
  isWhole: boolean;
};

export function getRowBlocks(items: GlyphStore, row: Row): RowBlock[] {
  if (!isMainRow(row)) {
    return items[row.from].map((block) => ({
      id: block.id,
      members: [block],
      start: block.startTimeMilis,
      end: blockEnd(block),
      isWhole: true
    }));
  }
  const blocks = Object.values(items)
    .slice(row.from, row.to + 1)
    .flat()
    .sort((a, b) => a.startTimeMilis - b.startTimeMilis);

  const groups: { members: GlyphBlock[]; start: number; end: number }[] = [];
  for (const block of blocks) {
    const last = groups.at(-1);
    if (last && block.startTimeMilis < last.end - kTolerance) {
      last.members.push(block);
      last.end = Math.max(last.end, blockEnd(block));
    } else {
      groups.push({ members: [block], start: block.startTimeMilis, end: blockEnd(block) });
    }
  }
  return groups.map((group) => {
    const { members, start, end } = group;
    // Dragged past others it joins them, but must keep the element that is being dragged.
    const selected = members.filter((block) => block.isSelected);
    const ids = (selected.length > 0 ? selected : members).map((block) => block.id);
    return {
      ...group,
      id: ids.reduce((a, b) => (a < b ? a : b)),
      isWhole:
        members.length === row.to - row.from + 1 &&
        members.every(
          (block) =>
            Math.abs(block.startTimeMilis - start) < kTolerance &&
            Math.abs(blockEnd(block) - end) < kTolerance
        )
    };
  });
}

/** One block that stands for all members: their span, and the average of their light. */
export function mergeMembers({ id, members, start, end }: RowBlock, row: Row): GlyphBlock {
  if (members.length === 1 && !isMainRow(row)) return members[0];
  const segments = row.to - row.from + 1;
  const effectData = new Array<number>(msToFrame(end - start)).fill(0);
  for (const block of members) {
    const first = msToFrame(block.startTimeMilis - start);
    block.effectData.forEach((value, i) => {
      if (first + i < effectData.length) effectData[first + i] += value / segments;
    });
  }
  return {
    ...members[0],
    id,
    glyphId: row.from,
    startTimeMilis: start,
    durationMilis: end - start,
    isSelected: members.some((block) => block.isSelected),
    effectData
  };
}

/**
 * Returns where each zone goes when the blocks in `zones` move by whole rows, as far as there are
 * rows. Blocks don't move into or out of main rows, which would leave them on a single segment
 * that nobody sees.
 */
export function moveByRows(rows: Row[], zones: number[], rowShift: number) {
  const rowOf = (zone: number) => rows.findIndex(({ from, to }) => from <= zone && zone <= to);
  const indexes = zones.map(rowOf);
  const shift = clamp(rowShift, -Math.min(...indexes), rows.length - 1 - Math.max(...indexes));
  const isBlocked = indexes.some((i) => isMainRow(rows[i]) || isMainRow(rows[i + shift]));
  return (zone: number) => (isBlocked ? zone : rows[rowOf(zone) + shift].from);
}
