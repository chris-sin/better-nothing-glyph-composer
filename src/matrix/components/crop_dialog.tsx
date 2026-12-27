import { useDrag } from '@use-gesture/react';
import { useEffect, useRef, useState } from 'react';
import { DialogShell } from '@/components/dialogs/dialog_shell';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import LabeledSlider from '@/components/ui/labeled-slider';
import { showError } from '@/lib/notify';
import { changeCrop, type CropCircle, cropSquare, defaultCrop, maxRadius } from '../lib/crop';

interface Props {
  file: File;
  onCancel: () => void;
  onDone: (crop: CropCircle) => void;
}

/** Lets people choose the round part of a video that the matrix shows. */
export function CropDialog({ file, onCancel, onDone }: Props) {
  const [crop, setCrop] = useState<CropCircle | null>(null);
  const largest = crop ? maxRadius(crop) : 0;

  return (
    <Dialog open onOpenChange={onCancel}>
      <DialogShell
        title="Choose the part to show"
        description="Drag the circle over what matters. The matrix is round, and simple shapes work best."
        actions={
          <Button disabled={!crop} onClick={() => crop && onDone(crop)}>
            Continue
          </Button>
        }
      >
        <CropVideo file={file} crop={crop} onChange={setCrop} onError={onCancel} />
        {crop && (
          <LabeledSlider
            label="Size"
            value={Math.round((crop.radius / largest) * 100)}
            {...{ initial: 100, min: 5, max: 100, step: 1 }}
            format={(value) => `${value}%`}
            onChange={(value) => setCrop(changeCrop(crop, { radius: (value / 100) * largest }))}
          />
        )}
      </DialogShell>
    </Dialog>
  );
}

interface VideoProps {
  file: File;
  crop: CropCircle | null;
  onChange: (crop: CropCircle) => void;
  onError: () => void;
}

function CropVideo({ file, crop, onChange, onError }: VideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    videoRef.current!.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const bind = useDrag(
    ({ movement: [x, y], first, memo, currentTarget }) => {
      const start: CropCircle = first ? crop! : memo;
      const svg = (currentTarget as SVGElement).ownerSVGElement!;
      const scale = start.videoWidth / svg.getBoundingClientRect().width;
      onChange(changeCrop(start, { x: start.x + x * scale, y: start.y + y * scale }));
      return start;
    },
    { pointer: { keys: false } }
  );

  // Drawn from the same square that FFmpeg cuts out, in video pixels.
  const square = crop && cropSquare(crop);
  const radius = square ? square.size / 2 : 0;
  const center = square && { cx: square.left + radius, cy: square.top + radius, r: radius };

  return (
    <div className="flex justify-center rounded-2xl border bg-black p-2">
      <div className="relative">
        <video
          ref={videoRef}
          onLoadedMetadata={({ currentTarget: { videoWidth, videoHeight } }) =>
            onChange(defaultCrop(videoWidth, videoHeight))
          }
          onError={() => {
            showError('Could not read this video', 'Please try another file.');
            onError();
          }}
          className="max-h-[45dvh] min-h-48 max-w-full"
          muted
          loop
          autoPlay
          playsInline
        />
        {crop && center && (
          <svg
            viewBox={`0 0 ${crop.videoWidth} ${crop.videoHeight}`}
            className="absolute inset-0 size-full"
          >
            <mask id="crop-circle">
              <rect width="100%" height="100%" fill="white" />
              <circle {...center} fill="black" />
            </mask>
            <rect width="100%" height="100%" fill="rgb(0 0 0 / 0.6)" mask="url(#crop-circle)" />
            <circle
              {...bind()}
              {...center}
              data-testid="crop-circle"
              fill="transparent"
              stroke="white"
              strokeWidth={2}
              vectorEffect="non-scaling-stroke"
              className="cursor-grab touch-none active:cursor-grabbing"
            />
          </svg>
        )}
      </div>
    </div>
  );
}
