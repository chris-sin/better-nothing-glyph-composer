import type { StateCreator } from 'zustand';
import { type AutoStyleId, kAutoStyles } from '@/auto_gen';
import { getLedGroups } from '@/lib/devices';
import { type EffectParams, initialValues } from '@/lib/params';
import type { AppStore } from '.';

export type AutoSettings = {
  style: AutoStyleId;
  /** Settings per style, only for those that were changed. */
  changed: Partial<Record<AutoStyleId, EffectParams>>;
  /** Lights to leave alone, by their first zone. */
  skippedLights: number[];
  /** Treats every zone as a light of its own. */
  splitsLights: boolean;
  /** Part of the song to fill in milliseconds, or null for all of it. */
  span: [from: number, to: number] | null;
};

export type AutoSlice = {
  auto: AutoSettings;
  updateAuto: (changes: Partial<AutoSettings>) => void;
};

export const createAutoSlice: StateCreator<AppStore, [], [], AutoSlice> = (set) => ({
  auto: { style: 'rhythm', changed: {}, skippedLights: [], splitsLights: false, span: null },
  updateAuto: (changes) => set((state) => ({ auto: { ...state.auto, ...changes } }))
});

export const getAutoValues = ({ style, changed }: AutoSettings): EffectParams =>
  changed[style] ?? initialValues(kAutoStyles[style].params);

/** The zones to fill, in groups that light up together. */
export function getAutoGroups({ auto, phoneModel }: AppStore): number[][] {
  const lights = getLedGroups(phoneModel).filter(([first]) => !auto.skippedLights.includes(first));
  return auto.splitsLights ? lights.flat().map((zone) => [zone]) : lights;
}
