import type { Field } from '../../draw/field';
import { hash01, sampleAt, wrap } from '../../draw/math';
import { MATRIX_SIZE } from '../../lib/matrix';
import type { MusicPulse } from '../../sync/music_pulse';

interface SkylineView {
  ground: number;
  /** Height of the tallest building. */
  tallest: number;
  /** How much of the height follows the music, 0-1. */
  reaction: number;
  body: number;
  windows: number;
  roof: number;
  /** Pixels the view has moved sideways. */
  offset?: number;
}

const BUILDINGS = 64;

/** A row of buildings that each follow a band; more windows light up with the treble. */
export function createSkyline(width: number, seed: number) {
  const heights = new Float32Array(BUILDINGS);
  const bandOf = (building: number) => hash01(building, 2, seed);

  return (field: Field, { bands, treble, frame }: MusicPulse, view: SkylineView): void => {
    const { ground, tallest, reaction, body, windows, roof, offset = 0 } = view;
    const seen = new Set<number>();
    for (let x = 0; x < MATRIX_SIZE; x++) {
      const position = x + offset;
      const building = Math.floor(position / width);
      if (width >= 3 && position - building * width < 1) continue;
      const slot = wrap(building, BUILDINGS);
      if (!seen.has(slot)) {
        seen.add(slot);
        heights[slot] += (sampleAt(bands, bandOf(building)) - heights[slot]) * 0.35;
      }
      const own = (0.35 + 0.65 * hash01(building, 1, seed)) * (1 - reaction);
      const height = tallest * (own + reaction * (0.25 + 0.75 * heights[slot]));
      const top = Math.ceil(ground - height);
      for (let y = top; y <= ground; y++) {
        const isWindow =
          (x + y) % 2 === 0 &&
          hash01(Math.floor(position) * 7 + y, Math.floor(frame / 8) + building, seed) <
            0.2 + 0.6 * treble;
        field.put(x, y, y === top ? roof : isWindow ? windows : body);
      }
    }
  };
}
