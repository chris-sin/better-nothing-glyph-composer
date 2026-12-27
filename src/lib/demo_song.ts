import { encodeWav } from './audio';

const kSampleRate = 22_050;
export const kDemoBeat = 500;
export const kDemoBeats = 16;

/** A drum on every beat with a hi-hat in between, to try things out before there is a song. */
export function makeDemoSong(): { buffer: AudioBuffer; file: File } {
  const buffer = new AudioBuffer({
    length: (kSampleRate * kDemoBeat * kDemoBeats) / 1000,
    sampleRate: kSampleRate,
    numberOfChannels: 1
  });
  const samples = buffer.getChannelData(0);
  const halfBeat = (kSampleRate * kDemoBeat) / 2000;
  for (let i = 0; i < samples.length; i++) {
    const hit = Math.floor(i / halfBeat);
    const time = (i % halfBeat) / kSampleRate;
    samples[i] =
      hit % 2 === 0
        ? Math.sin(2 * Math.PI * 60 * time) * Math.exp(-time * 12) * (hit % 4 === 0 ? 0.9 : 0.6)
        : Math.sin(i * i) * Math.exp(-time * 40) * 0.35;
  }
  const file = new File([encodeWav(buffer, 0, buffer.duration)], 'demo.wav', { type: 'audio/wav' });
  return { buffer, file };
}
