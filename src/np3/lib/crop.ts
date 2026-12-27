/** The circle a video is cropped to, in video pixels. */
export interface CropCircle {
  x: number;
  y: number;
  radius: number;
  scale: number;
  videoWidth: number;
  videoHeight: number;
}

const MIN_RADIUS = 10;
export const MIN_SCALE = 0.1;
export const MAX_SCALE = 3;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

export const defaultCrop = (videoWidth: number, videoHeight: number): CropCircle => ({
  x: videoWidth / 2,
  y: videoHeight / 2,
  radius: Math.min(videoWidth, videoHeight) * 0.2,
  scale: 1,
  videoWidth,
  videoHeight
});

export const radiusRange = ({ videoWidth, videoHeight }: CropCircle) => ({
  min: MIN_RADIUS,
  max: Math.max(MIN_RADIUS, Math.min(videoWidth, videoHeight) / 2)
});

/** The square around the circle, shrunk and moved so that it lies inside the video. */
export function cropSquare({ x, y, radius, scale, videoWidth, videoHeight }: CropCircle) {
  const size = Math.max(1, Math.floor(Math.min(radius * scale * 2, videoWidth, videoHeight)));
  return {
    size,
    left: Math.floor(clamp(x - size / 2, 0, videoWidth - size)),
    top: Math.floor(clamp(y - size / 2, 0, videoHeight - size))
  };
}
