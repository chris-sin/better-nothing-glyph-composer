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

// For the old timeline editor, until it is replaced.
export type DeltaUpdateBlock = {
  startTimeMilis?: number;
  durationMilis?: number;
  startingBrightness?: number;
  effectId?: number;
};

export type GlyphGenerationModel = {
  generationStartTimeMilis: number;
  generationEndTimeMilis: number;
  generationDurationMilis: number;
  generationBlockBrightnessPercentage: number;
  generationBlockEffectId: number;
  generationGapMilis: number;
  generationGlyphZone: number;
};
