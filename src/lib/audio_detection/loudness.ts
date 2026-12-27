const BARK_BANDS = 24;
/** Doubling the energy of a sound makes it seem less than twice as loud. */
const COMPRESSION = 0.23;

/** Pitch as the ear hears it. */
const toBark = (hertz: number) =>
  13 * Math.atan(hertz / 1315.8) + 3.5 * Math.atan((hertz / 7518) ** 2);

/** Returns a function that estimates how loud a spectrum sounds, by adding up 24 hearing bands. */
export function createLoudnessMeter(binCount: number, hertzPerBin: number) {
  const barks = Array.from({ length: binCount }, (_, bin) => toBark(bin * hertzPerBin));
  const bandWidth = barks[binCount - 1] / BARK_BANDS;
  const bandOfBin = barks.map((bark) => Math.max(0, Math.ceil(bark / bandWidth) - 1));

  return (spectrum: Float32Array): number => {
    const bands = new Float64Array(BARK_BANDS);
    for (let bin = 0; bin < binCount - 1; bin++) bands[bandOfBin[bin]] += spectrum[bin];
    return bands.reduce((total, energy) => total + energy ** COMPRESSION, 0);
  };
}
