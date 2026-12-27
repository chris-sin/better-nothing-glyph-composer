import {
  Circle,
  Eraser,
  type LucideIcon,
  Move,
  PaintBucket,
  Pencil,
  Slash,
  Square
} from 'lucide-react';
import type { Tool } from '../../lib/brush';

/** The drawing tools in the order of their buttons. */
export const TOOLS: { tool: Tool; label: string; Icon: LucideIcon; key: string; hint: string }[] = [
  {
    tool: 'pen',
    label: 'Pen',
    Icon: Pencil,
    key: 'B',
    hint: 'Drag on the matrix to draw. The right mouse button erases.'
  },
  {
    tool: 'eraser',
    label: 'Eraser',
    Icon: Eraser,
    key: 'E',
    hint: 'Drag over what you drew to take it away. The effect stays.'
  },
  { tool: 'line', label: 'Line', Icon: Slash, key: 'N', hint: 'Drag from one end to the other.' },
  {
    tool: 'rectangle',
    label: 'Rectangle',
    Icon: Square,
    key: 'R',
    hint: 'Drag from one corner to the opposite one.'
  },
  {
    tool: 'ellipse',
    label: 'Circle',
    Icon: Circle,
    key: 'O',
    hint: 'Drag from one corner of the circle to the opposite one.'
  },
  {
    tool: 'fill',
    label: 'Fill',
    Icon: PaintBucket,
    key: 'G',
    hint: 'Click an area to fill it up to the lines around it.'
  },
  {
    tool: 'move',
    label: 'Move',
    Icon: Move,
    key: 'V',
    hint: 'Drag to move the drawing of this frame.'
  }
];
