export type GlyphBlock = {
  id: string;
  startTimeMilis: number;
  durationMilis: number;
  startingBrightness: number;
  /** The zone (timeline row) this block belongs to. */
  glyphId: number;
  isSelected: boolean;
  /** A key of kEffectNames, or kImportedEffectId. */
  effectId: number;
  /** Brightness of each frame, exported as is. */
  effectData: number[];
};

export type BlockChanges = Partial<
  Pick<GlyphBlock, 'startTimeMilis' | 'durationMilis' | 'startingBrightness' | 'effectId'>
>;

export type GlyphStore = { [zone: number]: GlyphBlock[] };

/** Repeating blocks from `start` until `end`. Times are in ms, brightness is 0–4095. */
export type GlyphPattern = {
  zone: number | 'all';
  start: number;
  end: number;
  duration: number;
  gap: number;
  brightness: number;
  effectId: number;
};
