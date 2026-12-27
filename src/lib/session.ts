/** Encoded CUSTOM1 tag of a file without a watermark. */
export const kEmptyWatermark = 'eNoDAAAAAAE=';

/** Values read outside React's render cycle. Changing them never re-renders anything. */
export const session = {
  /** Playback position in milliseconds, updated many times a second. */
  audioPosition: 0,
  /** Moves the playhead, in milliseconds. Does nothing while no song is ready. */
  seek: (() => {}) as (milis: number) => void,
  audioUrl: undefined as string | undefined,
  watermark: kEmptyWatermark,
  /** The dots `watermark` was made from, for editing it again. */
  watermarkDots: [] as string[]
};
