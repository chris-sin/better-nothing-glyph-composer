import type { Matrix } from '../lib/matrix';

/** Makes up for thin lines that cover only part of a larger pixel. */
const GAIN = 1.6;

/** For each pixel of a row, the pixels of the larger row it covers and by how much. */
function shares(from: number, to: number): [index: number, share: number][][] {
  const step = from / to;
  return Array.from({ length: to }, (_, i) => {
    const [start, end] = [i * step, (i + 1) * step];
    const covered: [number, number][] = [];
    for (let j = Math.floor(start); j < Math.ceil(end - 1e-9); j++) {
      covered.push([j, (Math.min(end, j + 1) - Math.max(start, j)) / step]);
    }
    return covered;
  });
}

/** Returns a function that copies a picture to a smaller matrix, averaging by area. */
export function createShrink(from: Matrix, to: Matrix) {
  const row = shares(from.size, to.size);
  return (picture: Float32Array, target: Float32Array): void => {
    to.pixels.forEach(({ row: y, col: x }, i) => {
      let sum = 0;
      for (const [sourceY, shareY] of row[y]) {
        for (const [sourceX, shareX] of row[x]) {
          sum += picture[sourceY * from.size + sourceX] * shareY * shareX;
        }
      }
      target[i] = Math.min(1, sum * GAIN);
    });
  };
}
