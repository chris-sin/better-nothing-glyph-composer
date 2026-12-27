const SAMPLE_RATE = 44_100;
const BYTES_PER_SAMPLE = 2;
const HEADER_SIZE = 44;

/** A mono 16-bit WAV file without sound, for videos that have no audio track. */
export function createSilentWav(seconds: number): File {
  const dataSize = Math.floor(seconds * SAMPLE_RATE) * BYTES_PER_SAMPLE;
  const wav = new DataView(new ArrayBuffer(HEADER_SIZE + dataSize));
  const writeText = (offset: number, text: string) =>
    [...text].forEach((char, i) => wav.setUint8(offset + i, char.charCodeAt(0)));

  writeText(0, 'RIFF');
  wav.setUint32(4, HEADER_SIZE - 8 + dataSize, true);
  writeText(8, 'WAVEfmt ');
  wav.setUint32(16, 16, true); // size of the format block
  wav.setUint16(20, 1, true); // uncompressed
  wav.setUint16(22, 1, true); // channels
  wav.setUint32(24, SAMPLE_RATE, true);
  wav.setUint32(28, SAMPLE_RATE * BYTES_PER_SAMPLE, true);
  wav.setUint16(32, BYTES_PER_SAMPLE, true);
  wav.setUint16(34, BYTES_PER_SAMPLE * 8, true);
  writeText(36, 'data');
  wav.setUint32(40, dataSize, true);
  return new File([wav.buffer], 'silence.wav', { type: 'audio/wav' });
}
