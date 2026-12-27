import { BAND_COUNT, WAVE_SIZE } from '../lib/audio_analysis';
import { FINE_BINS } from '@/lib/audio_detection/fine_spectrum';

/**
 * The music as an effect sees it during one frame. Levels are 0-1, with the user's sensitivity and
 * fade already applied. The object is reused, so read it during the frame and don't keep it.
 */
export interface MusicPulse {
  /** False if the user turned "React to music" off: the values then follow a built-in rhythm. */
  reacting: boolean;
  /** Frames since the start. */
  frame: number;
  /** The sound the effect follows: `pulse` for the beat, otherwise the level of that range. */
  drive: number;
  /** Whether the followed sound has a hit in this frame. */
  hit: boolean;
  /** 1 on a hit, then fading. */
  pulse: number;
  /** Number of hits so far. */
  beats: number;
  energy: number;
  bass: number;
  mids: number;
  treble: number;
  /** -1 is left, 1 is right. */
  pan: number;
  /** Bass first. */
  bands: Float32Array;
  /** Not smoothed, and may exceed 1. */
  spectrum: Float32Array;
  /** The sound itself, as an oscilloscope shows it. */
  wave: Float32Array;
  /** Position within the beat (0 = on the beat), from a clock that runs at the song's tempo. */
  phase: number;
  /** Beats of that clock so far. */
  clock: number;
  bpm: number;
}

export const createPulse = (): MusicPulse => ({
  reacting: true,
  frame: 0,
  drive: 0,
  hit: false,
  pulse: 0,
  beats: 0,
  energy: 0,
  bass: 0,
  mids: 0,
  treble: 0,
  pan: 0,
  bands: new Float32Array(BAND_COUNT),
  spectrum: new Float32Array(FINE_BINS),
  wave: new Float32Array(WAVE_SIZE),
  phase: 0,
  clock: 0,
  bpm: 120
});
