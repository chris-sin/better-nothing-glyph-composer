import type { Field } from '../../draw/field';
import { ringAt, soft } from '../../draw/math';
import { CENTER, MATRIX_SIZE } from '../../lib/matrix';

export interface Lids {
  /** 0 is open and 1 closed. */
  closed: number;
  /** 0 makes straight lids and 1 almond-shaped ones. */
  curve: number;
  /** Whether they close from left and right, like a reptile's. */
  fromSides: boolean;
  /** Flattens the whole eye instead, like a cartoon. */
  squash: boolean;
}

export function closeLids(field: Field, { closed, curve, fromSides, squash }: Lids): void {
  if (closed < 0.01) return;
  const picture = field.levels.slice();
  const read = (along: number, across: number) => {
    if (across < 0 || across >= MATRIX_SIZE) return 0;
    return picture[fromSides ? along * MATRIX_SIZE + across : across * MATRIX_SIZE + along];
  };
  const opening = (1 - closed) * (CENTER + 0.5);

  field.paint(({ col, row, distance }) => {
    const [along, across] = fromSides ? [row, col] : [col, row];
    if (squash) {
      const source = CENTER + (across - CENTER) / Math.max(1 - closed * 0.92, 0.08);
      if (source < 0 || source > MATRIX_SIZE - 1) return 0;
      const before = Math.floor(source);
      const mix = source - before;
      return read(along, before) * (1 - mix) + read(along, before + 1) * mix;
    }
    // The opening is narrower at the corners, and closed lids sag into an arc.
    const corner = ((along - CENTER) / (CENTER + 0.5)) ** 2;
    const halfOpening = Math.max(0, opening - curve * 4 * corner);
    const middle = CENTER + curve * closed * 2.5 * (1 - corner);
    const fromMiddle = Math.abs(across - middle);
    const lidEdge = distance < CENTER + 0.3 ? ringAt(fromMiddle, halfOpening, 0.9) * 0.75 : 0;
    return Math.max(read(along, across) * soft(halfOpening, fromMiddle, 1), lidEdge);
  });
}
