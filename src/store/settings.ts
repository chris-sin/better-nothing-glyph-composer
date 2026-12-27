import type { StateCreator } from 'zustand';
import { kMaxBrightness } from '@/lib/consts';
import { clamp } from '@/lib/math';
import type { AppStore } from '.';

const kZoomStep = 1.5;
const kMinZoom = 4;
const kMaxZoom = 2000;

export type Settings = {
  newBlockDuration: number;
  newBlockBrightness: number;
  audioSpeed: number;
  /** Writes the row numbers next to the lights of the phone. */
  isZoneVisible: boolean;
  /** Shows the phone in a small window over the timeline, which then gets all the space. */
  isPhoneFloating: boolean;
  isKeyboardGestureEnabled: boolean;
  isMultiSelectActive: boolean;
  showHeavyUi: boolean;
  showHoverGlyphPreview: boolean;
  timelineRowHeight: number;
  bpm: number;
  /** Time of the first beat in milliseconds. */
  beatOffset: number;
  /** Shows the beats in the timeline, which blocks then snap to. */
  hasBeatGrid: boolean;
  /** Makes blocks line up with other blocks, the playhead and the beat grid. */
  isSnapOn: boolean;
  overwritePasteBrightness: boolean;
};

export type SettingsSlice = {
  settings: Settings;
  /** Timeline zoom in pixels per second. */
  zoom: number;
  updateSettings: (changes: Partial<Settings>) => void;
  setZoom: (zoom: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
};

export const createSettingsSlice: StateCreator<AppStore, [], [], SettingsSlice> = (set, get) => ({
  zoom: 160,
  settings: {
    newBlockDuration: 500,
    newBlockBrightness: kMaxBrightness,
    audioSpeed: 1,
    isZoneVisible: false,
    isPhoneFloating: false,
    isKeyboardGestureEnabled: true,
    isMultiSelectActive: false,
    showHeavyUi: true,
    showHoverGlyphPreview: true,
    timelineRowHeight: 36,
    bpm: 120,
    beatOffset: 0,
    hasBeatGrid: false,
    isSnapOn: true,
    overwritePasteBrightness: false
  },

  updateSettings: (changes) => set((state) => ({ settings: { ...state.settings, ...changes } })),

  setZoom: (zoom) => set({ zoom: clamp(zoom, kMinZoom, kMaxZoom) }),
  zoomIn: () => get().setZoom(get().zoom * kZoomStep),
  zoomOut: () => get().setZoom(get().zoom / kZoomStep)
});
