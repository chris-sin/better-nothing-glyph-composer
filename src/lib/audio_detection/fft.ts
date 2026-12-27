/** Fades the ends of a piece of sound out, so that cutting it does not add frequencies. */
export const hannWindow = (size: number) =>
  Float32Array.from(
    { length: size },
    (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (size - 1))
  );

/**
 * Returns a function that measures the amplitude of each frequency in `size` samples (a power of
 * two). Bin `i` covers `i * sampleRate / size` Hz, and a sine wave of amplitude 1 measures about 1.
 */
export function createSpectrumAnalyser(size: number) {
  const angle = (index: number) => (2 * Math.PI * index) / size;
  const window = hannWindow(size);
  const cos = Float32Array.from({ length: size / 2 }, (_, i) => Math.cos(angle(i)));
  const sin = Float32Array.from({ length: size / 2 }, (_, i) => Math.sin(angle(i)));
  const bits = Math.log2(size);
  const reversed = Uint32Array.from({ length: size }, (_, index) => {
    let result = 0;
    for (let bit = 0; bit < bits; bit++) result |= ((index >> bit) & 1) << (bits - 1 - bit);
    return result;
  });
  const real = new Float32Array(size);
  const imaginary = new Float32Array(size);
  const magnitudes = new Float32Array(size / 2);

  /** The result is reused by the next call. */
  return (sampleAt: (offset: number) => number): Float32Array => {
    for (let i = 0; i < size; i++) real[reversed[i]] = sampleAt(i) * window[i];
    imaginary.fill(0);

    for (let half = 1; half < size; half *= 2) {
      const stride = size / (half * 2);
      for (let start = 0; start < size; start += half * 2) {
        for (let k = 0; k < half; k++) {
          const a = start + k;
          const b = a + half;
          const c = cos[k * stride];
          const s = sin[k * stride];
          const re = real[b] * c + imaginary[b] * s;
          const im = imaginary[b] * c - real[b] * s;
          real[b] = real[a] - re;
          imaginary[b] = imaginary[a] - im;
          real[a] += re;
          imaginary[a] += im;
        }
      }
    }

    // The Hann window halves the amplitude, and half of it sits in the mirrored bins.
    for (let i = 0; i < size / 2; i++)
      magnitudes[i] = Math.hypot(real[i], imaginary[i]) * (4 / size);
    return magnitudes;
  };
}
