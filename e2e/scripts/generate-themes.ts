/**
 * Makes the sample songs in `e2e/assets/`, with the exact time of every drum hit in `themes.json`.
 * The result is in Git, so this only needs to run after changing a song: `bun run generate-themes`.
 * Requires FFmpeg.
 */
import { execFileSync } from 'child_process';
import { writeFileSync } from 'fs';
import path from 'path';

const RATE = 44_100;
const ASSETS = path.join(import.meta.dirname, '../assets');

type Drum = 'kick' | 'snare' | 'hat';
/** Gives one sample, `t` seconds after the sound began. */
type Voice = (t: number) => number;

interface Theme {
  name: string;
  bpm: number;
  bars: number;
  /** Sixteenth notes per bar on which each drum plays, from 0 to 15. */
  drums: Record<Drum, number[]>;
  /** Delay of every second sixteenth note, as a part of its length. */
  swing: number;
  drumLevel: number;
  /** Notes in Hz. The bass plays one per bar, the chord sounds throughout. */
  bass: number[];
  chord: number[];
  chordLevel: number;
  /** Higher values squash the song more, like loud modern masters. */
  drive: number;
}

const THEMES: Theme[] = [
  {
    name: 'house',
    bpm: 124,
    bars: 6,
    drums: { kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14] },
    swing: 0,
    drumLevel: 0.9,
    bass: [55, 55, 65.4, 49],
    chord: [220, 261.6, 329.6],
    chordLevel: 0.05,
    drive: 1.6
  },
  {
    name: 'lofi',
    bpm: 80,
    bars: 4,
    drums: { kick: [0, 7, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    swing: 0.3,
    drumLevel: 0.4,
    bass: [43.7, 49, 41.2, 55],
    chord: [174.6, 220, 261.6, 329.6],
    chordLevel: 0.08,
    drive: 1
  },
  {
    name: 'drum-and-bass',
    bpm: 174,
    bars: 8,
    drums: { kick: [0, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14] },
    swing: 0,
    drumLevel: 0.9,
    bass: [43.7, 43.7, 51.9, 38.9],
    chord: [174.6, 207.7, 261.6],
    chordLevel: 0.06,
    drive: 3
  }
];

/** Repeatable noise from -1 to 1. */
const noise = (seed: number) => {
  const value = Math.sin(seed * 12.9898) * 43758.5453;
  return (value - Math.floor(value)) * 2 - 1;
};
const sine = (hertz: number, t: number) => Math.sin(2 * Math.PI * hertz * t);

const VOICES: Record<Drum, { seconds: number; pan: number; voice: Voice }> = {
  kick: {
    seconds: 0.3,
    pan: 0,
    // The pitch falls from 160 to 50 Hz.
    voice: (t) =>
      Math.sin(2 * Math.PI * (50 * t + (110 / 30) * (1 - Math.exp(-30 * t)))) * Math.exp(-12 * t)
  },
  snare: {
    seconds: 0.2,
    pan: 0,
    voice: (t) => (0.6 * noise(t * RATE) + 0.4 * sine(190, t)) * Math.exp(-20 * t)
  },
  hat: { seconds: 0.06, pan: 0.5, voice: (t) => 0.35 * noise(t * RATE + 0.5) * Math.exp(-70 * t) }
};

function render(theme: Theme) {
  const step = 60 / theme.bpm / 4;
  const barSeconds = step * 16;
  const length = Math.round(theme.bars * barSeconds * RATE);
  const channels = [new Float64Array(length), new Float64Array(length)];

  const hits = Object.fromEntries(
    (Object.keys(VOICES) as Drum[]).map((drum) => [
      drum,
      Array.from({ length: theme.bars }, (_, bar) =>
        theme.drums[drum].map((s) => bar * barSeconds + (s + (s % 2) * theme.swing) * step)
      ).flat()
    ])
  ) as Record<Drum, number[]>;

  for (const [drum, times] of Object.entries(hits) as [Drum, number[]][]) {
    const { seconds, pan, voice } = VOICES[drum];
    for (const time of times) {
      const start = Math.round(time * RATE);
      for (let i = 0; i < seconds * RATE && start + i < length; i++) {
        const sample = voice(i / RATE) * theme.drumLevel;
        channels[0][start + i] += sample * (1 - pan);
        channels[1][start + i] += sample * (1 + pan);
      }
    }
  }

  for (let i = 0; i < length; i++) {
    const t = i / RATE;
    const bass = theme.bass[Math.floor(t / barSeconds) % theme.bass.length];
    const tones =
      0.2 * (sine(bass, t) + 0.3 * sine(bass * 2, t)) +
      theme.chordLevel * theme.chord.reduce((sum, hertz) => sum + sine(hertz, t), 0);
    for (const channel of channels) {
      channel[i] = Math.tanh((channel[i] + tones) * theme.drive) * 0.95;
    }
  }
  return { channels, hits };
}

const allHits: Record<string, { bpm: number; seconds: number; hits: Record<Drum, number[]> }> = {};
for (const theme of THEMES) {
  const { channels, hits } = render(theme);
  const pcm = Float32Array.from(
    { length: channels[0].length * 2 },
    (_, i) => channels[i % 2][i >> 1]
  );
  const input = ['-f', 'f32le', '-ar', String(RATE), '-ac', '2', '-i', 'pipe:0'];
  const output = ['-b:a', '160k', path.join(ASSETS, `${theme.name}.mp3`)];
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...input, ...output], {
    input: Buffer.from(pcm.buffer)
  });
  allHits[theme.name] = { bpm: theme.bpm, seconds: channels[0].length / RATE, hits };
}
writeFileSync(
  path.join(ASSETS, 'themes.json'),
  `${JSON.stringify(allHits, (_, value) =>
    typeof value === 'number' ? Number(value.toFixed(4)) : value
  )}\n`
);
