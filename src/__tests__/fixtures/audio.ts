import { analyseAudio } from '@/matrix/lib/audio_analysis';

const SAMPLE_RATE = 44_100;

type Wave = (seconds: number) => number;

export const tone =
  (hertz: number, amplitude: number): Wave =>
  (seconds) =>
    amplitude * Math.sin(2 * Math.PI * hertz * seconds);

/** The parts of an `AudioBuffer` that the app reads, filled from one function per channel. */
export function createAudioBuffer(seconds: number, ...channels: Wave[]): AudioBuffer {
  const data = channels.map((wave) =>
    Float32Array.from({ length: SAMPLE_RATE * seconds }, (_, i) => wave(i / SAMPLE_RATE))
  );
  return {
    duration: seconds,
    sampleRate: SAMPLE_RATE,
    numberOfChannels: data.length,
    length: SAMPLE_RATE * seconds,
    getChannelData: (channel: number) => data[channel]
  } as unknown as AudioBuffer;
}

export const analyse = (seconds: number, ...channels: Wave[]) =>
  analyseAudio(createAudioBuffer(seconds, ...channels), idleJob());

export const idleJob = () => ({ signal: new AbortController().signal, report: () => {} });
