import { TAU } from '../draw/math';
import { WAVE_SECONDS, WAVE_SIZE } from '../lib/audio_analysis';
import { FPS } from '../lib/matrix';
import type { MusicPulse } from './music_pulse';

/** 80 beats per minute. */
const FRAMES_PER_BEAT = 45;

/** Moves an effect without music: a slow metronome and calm breathing. */
export function applyIdleRhythm(music: MusicPulse, followsBeat: boolean, fade: number): void {
  const { frame, bands, spectrum, wave } = music;
  const seconds = frame / FPS;
  const breath = (offset: number) => 0.55 + 0.2 * Math.sin((TAU * seconds) / 4 + offset);

  music.reacting = false;
  music.hit = frame % FRAMES_PER_BEAT === 0;
  if (music.hit) music.beats++;
  music.pulse = music.hit ? 1 : music.pulse * fade;
  [music.energy, music.bass, music.mids, music.treble] = [0, 1, 2, 3].map(breath);
  music.drive = followsBeat ? music.pulse * 0.6 : music.energy;
  music.pan = 0.4 * Math.sin(seconds * 0.5);
  music.phase = (frame % FRAMES_PER_BEAT) / FRAMES_PER_BEAT;
  music.clock = Math.floor(frame / FRAMES_PER_BEAT);
  music.bpm = (60 * FPS) / FRAMES_PER_BEAT;

  for (let i = 0; i < bands.length; i++) bands[i] = 0.45 + 0.25 * Math.sin(seconds * 0.9 - i * 0.5);
  for (let i = 0; i < spectrum.length; i++) {
    spectrum[i] =
      0.45 + 0.3 * Math.sin(seconds * 0.8 - i * 0.025) * Math.sin(seconds * 0.23 + i * 0.011);
  }
  for (let i = 0; i < WAVE_SIZE; i++) {
    const t = seconds + (i * WAVE_SECONDS) / WAVE_SIZE;
    wave[i] =
      0.45 * music.pulse * Math.sin(TAU * 70 * t) + 0.25 * Math.sin(TAU * 220 * t + seconds);
  }
}
