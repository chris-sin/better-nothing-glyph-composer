import { beats, smooth } from './beats';
import { frequency } from './frequency';
import type { AutoStyle } from './generate';
import { pattern } from './pattern';
import { rhythm } from './rhythm';

export const kAutoStyles = { rhythm, beats, smooth, frequency, pattern } satisfies Record<
  string,
  AutoStyle
>;
export type AutoStyleId = keyof typeof kAutoStyles;
export { makeShow } from './make_show';
