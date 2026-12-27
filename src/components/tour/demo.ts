import type { Song } from '@/hooks/use_audio_project';
import { encodeWav } from '@/lib/audio';
import { createBlock, sortBlocks } from '@/lib/blocks';
import { kMaxBrightness } from '@/lib/consts';
import type { GlyphStore } from '@/lib/glyph_model';
import { closeProject, resetProject, useAppStore } from '@/store';

const kSampleRate = 22_050;
const kBeat = 500;
const kBeats = 16;
const [kFadeOut, kFadeInOut, kHeartbeat] = [3, 4, 7];

/** A drum on every beat with a hi-hat in between. It is only seen, as the demo plays silently. */
function makeSong(): Song {
  const buffer = new AudioBuffer({
    length: (kSampleRate * kBeat * kBeats) / 1000,
    sampleRate: kSampleRate,
    numberOfChannels: 1
  });
  const samples = buffer.getChannelData(0);
  const halfBeat = (kSampleRate * kBeat) / 2000;
  for (let i = 0; i < samples.length; i++) {
    const hit = Math.floor(i / halfBeat);
    const time = (i % halfBeat) / kSampleRate;
    samples[i] =
      hit % 2 === 0
        ? Math.sin(2 * Math.PI * 60 * time) * Math.exp(-time * 12) * (hit % 4 === 0 ? 0.9 : 0.6)
        : Math.sin(i * i) * Math.exp(-time * 40) * 0.35;
  }
  const file = new File([encodeWav(buffer, 0, buffer.duration)], 'demo.wav', { type: 'audio/wav' });
  return { name: 'demo_song.mp3', file, url: URL.createObjectURL(file) };
}

/** A small show for Phone (2): zones 0–2 are lights 1–3, 3–18 light 4 and 25–32 light 10. */
export function makeDemoBlocks(items: GlyphStore): GlyphStore {
  const show = { ...items };
  const add = (glyphId: number, beat: number, beats: number, effectId: number, level = 1) => {
    const block = createBlock({
      glyphId,
      startTimeMilis: beat * kBeat,
      durationMilis: beats * kBeat,
      startingBrightness: Math.round(kMaxBrightness * level),
      effectId
    });
    show[glyphId] = [...show[glyphId], { ...block, isSelected: glyphId === 0 && beat < 4 }];
  };

  for (let beat = 0; beat < kBeats; beat++) {
    if (beat % 2 === 0) add(0, beat, 0.75, kFadeOut);
    else [1, 2].forEach((zone) => add(zone, beat, 0.75, kFadeOut, 0.8));
    add(19 + (beat % 4), beat, 0.9, kFadeOut, 0.7);
  }
  for (let bar = 0; bar < kBeats; bar += 8) {
    // The ring fills up segment by segment, and then breathes as a whole.
    for (let i = 0; i < 16; i++) {
      add(3 + i, bar + i / 4, 0.75, kFadeOut);
      add(3 + i, bar + 5, 2.5, kFadeInOut, 0.8);
    }
    for (let i = 0; i < 8; i++) add(32 - i, bar + 4 + i / 2, 0.45, kFadeOut);
    [23, 24].forEach((zone) => add(zone, bar + 4, 3.5, kHeartbeat));
  }
  return sortBlocks(show);
}

/** Fills the empty editor with something to look at. */
export function startDemo(): Song {
  resetProject('NP2');
  const { items, updateSettings, setZoom } = useAppStore.getState();
  useAppStore.setState({ items: makeDemoBlocks(items) });
  updateSettings({ bpm: 60_000 / kBeat, beatOffset: 0, hasBeatGrid: true });
  setZoom(120);
  return makeSong();
}

export function stopDemo(song: Song) {
  closeProject();
  URL.revokeObjectURL(song.url);
}
