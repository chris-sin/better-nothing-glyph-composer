/** Decodes an audio file and releases the audio device again. */
export async function decodeAudio(file: Blob): Promise<AudioBuffer> {
  const context = new AudioContext();
  try {
    return await context.decodeAudioData(await file.arrayBuffer());
  } finally {
    await context.close();
  }
}

/** Average loudness of `count` equal parts of the audio, for drawing a waveform. */
export function getPeaks(buffer: AudioBuffer, count: number): number[] {
  const samples = buffer.getChannelData(0);
  const size = Math.max(1, Math.floor(samples.length / count));
  return Array.from({ length: Math.min(count, samples.length) }, (_, i) => {
    let sum = 0;
    for (let j = i * size; j < (i + 1) * size; j++) sum += Math.abs(samples[j]);
    return sum / size;
  });
}

const kHeaderSize = 44;

/** Writes part of the audio, given in seconds, as a 16-bit WAV file. */
export function encodeWav(buffer: AudioBuffer, start: number, end: number): Blob {
  const { sampleRate, numberOfChannels, length } = buffer;
  const from = Math.floor(start * sampleRate);
  const to = Math.min(Math.floor(end * sampleRate), length);
  const channels = Array.from({ length: numberOfChannels }, (_, i) => buffer.getChannelData(i));
  const dataSize = Math.max(0, to - from) * numberOfChannels * 2;
  const view = new DataView(new ArrayBuffer(kHeaderSize + dataSize));

  const text = (offset: number, value: string) =>
    [...value].forEach((char, i) => view.setUint8(offset + i, char.charCodeAt(0)));

  text(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numberOfChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numberOfChannels * 2, true);
  view.setUint16(32, numberOfChannels * 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = kHeaderSize;
  for (let i = from; i < to; i++) {
    for (const samples of channels) {
      view.setInt16(offset, Math.max(-1, Math.min(1, samples[i])) * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([view], { type: 'audio/wav' });
}
