import { useMemo } from 'react';
import type { StateCreator } from 'zustand';
import { mapRows } from '@/lib/blocks';
import { getLedGroups } from '@/lib/devices';
import { getRows, type Row } from '@/lib/rows';
import { type AppStore, useAppStore } from '.';

export type RowsSlice = {
  /** Long lights shown as one row, by their first zone. */
  collapsedLights: number[];
  setCollapsedLights: (lights: number[]) => void;
  toggleLight: (light: number) => void;
};

export const createRowsSlice: StateCreator<AppStore, [], [], RowsSlice> = (set, get) => ({
  collapsedLights: [],

  setCollapsedLights: (collapsedLights) => {
    // Else a main row could look selected while only some of its segments are.
    const zones = new Set(
      getLedGroups(get().phoneModel)
        .filter(([light]) => collapsedLights.includes(light))
        .flat()
    );
    const items = mapRows(get().items, (row) =>
      row.some((block) => block.isSelected && zones.has(block.glyphId))
        ? row.map((block) => ({ ...block, isSelected: false }))
        : row
    );
    set({ collapsedLights, items });
  },

  toggleLight: (light) => {
    const { collapsedLights, setCollapsedLights } = get();
    setCollapsedLights(
      collapsedLights.includes(light)
        ? collapsedLights.filter((other) => other !== light)
        : [...collapsedLights, light]
    );
  }
});

export function useRows(): Row[] {
  const phoneModel = useAppStore((state) => state.phoneModel);
  const collapsedLights = useAppStore((state) => state.collapsedLights);
  return useMemo(() => getRows(phoneModel, collapsedLights), [phoneModel, collapsedLights]);
}

/** The rows as they are now, for event handlers. */
export function getCurrentRows(): Row[] {
  const { phoneModel, collapsedLights } = useAppStore.getState();
  return getRows(phoneModel, collapsedLights);
}
