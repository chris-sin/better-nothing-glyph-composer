import type { Settings } from '@/store/settings';

type KeysOf<T> = { [K in keyof Settings]: Settings[K] extends T ? K : never }[keyof Settings];

export type Field = { label: string; hint?: string } & (
  | { switch: KeysOf<boolean> }
  | { number: KeysOf<number>; min: number; max: number; step?: number; isPercent?: boolean }
);

/** Used for every block that is added from now on. */
export const kNewBlockFields: Field[] = [
  { label: 'Duration (ms)', number: 'newBlockDuration', min: 20, max: 10_000 },
  { label: 'Brightness (%)', number: 'newBlockBrightness', min: 1, max: 100, isPercent: true },
  {
    label: 'Use for pasted blocks',
    hint: 'Give pasted blocks this brightness too',
    switch: 'overwritePasteBrightness'
  }
];

export const kSettingsGroups: { title: string; fields: Field[] }[] = [
  {
    title: 'Beat and snapping',
    fields: [
      {
        label: 'Snap while dragging',
        hint: 'Blocks line up with other blocks, the playhead and the beat. Hold Alt to drag freely.',
        switch: 'isSnapOn'
      },
      {
        label: 'Show the beat',
        hint: 'Draws lines on the beat of the song, for blocks to snap to',
        switch: 'hasBeatGrid'
      },
      {
        label: 'Tempo (BPM)',
        hint: 'Found automatically when a song opens',
        number: 'bpm',
        min: 20,
        max: 400,
        step: 0.01
      },
      { label: 'First beat (ms)', number: 'beatOffset', min: 0, max: 60_000 }
    ]
  },
  {
    title: 'Timeline',
    fields: [
      { label: 'Row height (px)', number: 'timelineRowHeight', min: 10, max: 200 },
      {
        label: 'Show brightness in blocks',
        hint: 'Draws the light of every frame. May be slow with many blocks.',
        switch: 'showHeavyUi'
      },
      {
        label: 'Keep selection when clicking',
        hint: 'Clicking a block keeps the others selected, as Shift + click always does',
        switch: 'isMultiSelectActive'
      },
      { label: 'Keyboard shortcuts', hint: 'Listed under Help', switch: 'isKeyboardGestureEnabled' }
    ]
  },
  {
    title: 'Phone and playback',
    fields: [
      {
        label: 'Point out lights on hover',
        hint: 'Shows which light a row or button belongs to',
        switch: 'showHoverGlyphPreview'
      },
      {
        label: 'Playback speed',
        hint: 'From 0.1× to 16×. The exported ringtone always plays at 1×.',
        number: 'audioSpeed',
        min: 0.1,
        max: 16,
        step: 0.05
      }
    ]
  }
];
