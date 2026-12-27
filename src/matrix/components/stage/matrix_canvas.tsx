import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import type { Matrix } from '../../lib/matrix';

type Props = ComponentProps<'canvas'> & { matrix: Matrix };

/** Paint on it with `paintMatrix`. A mask cuts one dot out of every pixel, which makes round LEDs. */
export function MatrixCanvas({ matrix: { size }, className, style, ...props }: Props) {
  return (
    <canvas
      width={size}
      height={size}
      aria-hidden
      className={cn('led-matrix aspect-square w-full', className)}
      style={{ maskSize: `${100 / size}% ${100 / size}%`, ...style }}
      {...props}
    />
  );
}
