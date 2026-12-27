import { clamp } from '@/lib/math';

/** The circle a video is cropped to, in video pixels. */
export interface CropCircle {
  x: number;
  y: number;
  radius: number;
  videoWidth: number;
  videoHeight: number;
}

const MIN_RADIUS = 10;

export const maxRadius = ({ videoWidth, videoHeight }: CropCircle) =>
  Math.max(MIN_RADIUS, Math.min(videoWidth, videoHeight) / 2);

/** As large as fits, in the middle. */
export function defaultCrop(videoWidth: number, videoHeight: number): CropCircle {
  const crop = { x: videoWidth / 2, y: videoHeight / 2, radius: 0, videoWidth, videoHeight };
  return { ...crop, radius: maxRadius(crop) };
}

/** Changes the circle, but keeps all of it inside the video. */
export function changeCrop(crop: CropCircle, changes: Partial<CropCircle>): CropCircle {
  const next = { ...crop, ...changes };
  const radius = clamp(next.radius, MIN_RADIUS, maxRadius(crop));
  return {
    ...next,
    radius,
    x: clamp(next.x, radius, crop.videoWidth - radius),
    y: clamp(next.y, radius, crop.videoHeight - radius)
  };
}

/** The square around the circle, in whole pixels inside the video. */
export function cropSquare({ x, y, radius, videoWidth, videoHeight }: CropCircle) {
  const size = Math.max(1, Math.floor(Math.min(radius * 2, videoWidth, videoHeight)));
  return {
    size,
    left: Math.floor(clamp(x - size / 2, 0, videoWidth - size)),
    top: Math.floor(clamp(y - size / 2, 0, videoHeight - size))
  };
}
