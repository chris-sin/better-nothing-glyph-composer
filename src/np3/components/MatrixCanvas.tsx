import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';
import { MATRIX_SIZE } from '../lib/matrix';

/** Paint on it with `paintMatrix`. */
export default function MatrixCanvas({ className, ...props }: ComponentProps<'canvas'>) {
  return (
    <canvas
      width={MATRIX_SIZE}
      height={MATRIX_SIZE}
      aria-hidden
      className={cn('led-matrix aspect-square w-full', className)}
      {...props}
    />
  );
}
