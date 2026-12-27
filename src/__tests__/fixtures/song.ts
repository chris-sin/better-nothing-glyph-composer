import { createAudioBuffer } from './audio';

const BEAT = 60 / 124;
export const SONG_SECONDS = 6;

/** Noise that is the same on every run. */
const noise = (t: number) => {
  const x = Math.sin(Math.round(t * 44_100) * 12.9898) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
};
const sine = (hertz: number, t: number) => Math.sin(2 * Math.PI * hertz * t);

/** Kick on every beat, snare on every second one, off-beat hats, a bass line and a panned chord. */
const mix = (chordLevel: number) => (t: number) => {
  const beat = Math.floor(t / BEAT);
  const sinceBeat = t - beat * BEAT;
  const sinceHat = (t + BEAT / 2) % BEAT;
  // The drums rest for two beats, so that the light has to follow a quiet part as well.
  const drums = beat === 6 || beat === 7 ? 0 : 1;
  const kick = Math.exp(-sinceBeat * 18) * sine(55 + 60 * Math.exp(-sinceBeat * 30), sinceBeat);
  const snare = beat % 2 === 1 ? Math.exp(-sinceBeat * 22) * noise(t) : 0;
  const hat = Math.exp(-sinceHat * 60) * (noise(t) - noise(t - 1 / 44_100)) * 0.5;
  const bass = sine([55, 65.4, 49][beat % 3], t);
  const chord = sine(220, t) + sine(329.6, t) + sine(1318.5, t) * 0.5;
  return 0.5 * drums * (kick + 0.5 * snare + 0.3 * hat) + 0.12 * bass + chordLevel * chord;
};

export const createSong = () => createAudioBuffer(SONG_SECONDS, mix(0.03), mix(0.06));
