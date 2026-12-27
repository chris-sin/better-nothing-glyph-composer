import { clamp, fadePerFrame } from '../draw/math';
import type { AudioMoment } from '../lib/audio_analysis';
import { FPS } from '../lib/matrix';
import { highest } from '@/lib/audio_detection/fine_spectrum';
import { BASS, BEAT, binsBetween, createHitDetector } from '@/lib/audio_detection/hit_detector';
import { applyIdleRhythm } from './idle_rhythm';
import { createPulse, type MusicPulse } from './music_pulse';

export interface SyncSettings {
  react: number;
  /** Index into `FOLLOW_OPTIONS`. */
  follow: number;
  sensitivity: number;
  /** How long a hit takes to fade, in milliseconds. */
  fade: number;
}

/** Levels below this stay dark, so that noise does not show. */
const GATE = 0.06;
/** Light rises almost at once: a delay of more than about 45 ms is visible. */
const ATTACK = 0.7;
/** Loudness is relative to the loudest recent moment, which is forgotten with a half-life of 6 s. */
const LOUDEST_KEPT = 0.5 ** (1 / (6 * FPS));
const SILENCE = 0.003;
/** 120 beats per minute, until the tempo is known. */
const DEFAULT_PERIOD = 30;
/** How far a hit pulls the beat clock onto itself. */
const CLOCK_PULL = 0.6;

const BASS_BINS = binsBetween(30, 250);
const MID_BINS = binsBetween(250, 4000);
const TREBLE_BINS = binsBetween(4000, 16_000);

/**
 * Turns the measured sound into what effects react to. Every effect uses this, so they all follow
 * the music in the same way. Must be given the frames in order.
 */
export function createMusicSync({ react, follow, sensitivity, fade }: SyncSettings) {
  const music = createPulse();
  const fadeKept = fadePerFrame(fade);
  const gain = 2 ** ((sensitivity - 0.5) * 2);
  const hits = createHitDetector(follow, sensitivity);
  let loudest = 0;

  const approach = (current: number, target: number) =>
    target > current
      ? current + (target - current) * ATTACK
      : target + (current - target) * fadeKept;
  const gated = (level: number) => clamp((level * gain - GATE) / (1 - GATE));

  const measureLevels = ({ level, left, right, bands, spectrum, wave }: AudioMoment) => {
    loudest = Math.max(level, SILENCE, loudest * LOUDEST_KEPT);
    music.energy = approach(music.energy, gated(level / loudest));
    music.bass = approach(music.bass, gated(highest(spectrum, ...BASS_BINS)));
    music.mids = approach(music.mids, gated(highest(spectrum, ...MID_BINS)));
    music.treble = approach(music.treble, gated(highest(spectrum, ...TREBLE_BINS)));
    music.pan = left + right > 0 ? (right - left) / (left + right) : 0;
    bands.forEach((band, i) => {
      music.bands[i] = approach(music.bands[i], Math.min(1, band * gain));
    });
    for (let i = 0; i < spectrum.length; i++) music.spectrum[i] = spectrum[i] * gain;
    for (let i = 0; i < wave.length; i++) music.wave[i] = wave[i] * gain;
  };

  const advanceClock = () => {
    const period = hits.beatPeriod || DEFAULT_PERIOD;
    if (music.hit && (follow === BEAT || follow === BASS)) {
      music.phase -= (music.phase > 0.5 ? music.phase - 1 : music.phase) * CLOCK_PULL;
    }
    music.phase += 1 / period;
    if (music.phase >= 1) {
      music.phase -= 1;
      music.clock++;
    }
    music.bpm = (60 * FPS) / period;
  };

  return (frame: number, moment: AudioMoment): MusicPulse => {
    music.frame = frame;
    if (!react) {
      applyIdleRhythm(music, follow === BEAT, fadeKept);
      return music;
    }
    music.hit = hits.next(moment.spectrum);
    if (music.hit) music.beats++;
    music.pulse = music.hit ? 1 : music.pulse * fadeKept;
    measureLevels(moment);
    advanceClock();
    music.drive = [music.pulse, music.bass, music.energy, music.mids, music.treble][follow];
    return music;
  };
}
