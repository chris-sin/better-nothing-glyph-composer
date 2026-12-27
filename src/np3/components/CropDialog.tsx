import { RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  type CropCircle,
  cropSquare,
  defaultCrop,
  MAX_SCALE,
  MIN_SCALE,
  radiusRange
} from '../lib/crop';

interface CropDialogProps {
  videoFile: File;
  onApply: (crop: CropCircle) => void;
  onCancel: () => void;
}

const OUTLINE_BUTTON = 'border-white/20 text-white hover:bg-white/10';

export default function CropDialog({ videoFile, onApply, onCancel }: CropDialogProps) {
  const [crop, setCrop] = useState<CropCircle | null>(null);

  const change = (changes: Partial<CropCircle>) => setCrop(crop && { ...crop, ...changes });
  const zoom = (step: number) =>
    crop && change({ scale: Math.max(MIN_SCALE, Math.min(MAX_SCALE, crop.scale + step)) });

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-black border border-white/20 rounded-lg p-6 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">Circle Crop Video</h2>
          <Button
            variant="ghost"
            size="sm"
            onClick={onCancel}
            aria-label="Cancel crop"
            className="text-white hover:text-white hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-white">Preview</h3>
            <CropPreview
              videoFile={videoFile}
              crop={crop}
              onSizeKnown={(width, height) => setCrop(defaultCrop(width, height))}
            />
            {crop && (
              <p className="text-xs text-white/50 text-center">
                Original dimensions: {crop.videoWidth} × {crop.videoHeight}
              </p>
            )}
          </div>

          <div className="space-y-6">
            {crop && (
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-white">Crop Settings</h3>
                <PixelSlider
                  label="Center X Position"
                  value={crop.x}
                  max={crop.videoWidth}
                  onChange={(x) => change({ x })}
                />
                <PixelSlider
                  label="Center Y Position"
                  value={crop.y}
                  max={crop.videoHeight}
                  onChange={(y) => change({ y })}
                />
                <PixelSlider
                  label="Circle Radius"
                  value={crop.radius}
                  {...radiusRange(crop)}
                  onChange={(radius) => change({ radius })}
                />
                <div>
                  <p className="text-sm text-white/70 mb-2">Scale</p>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label="Smaller"
                      onClick={() => zoom(-0.1)}
                      className={OUTLINE_BUTTON}
                    >
                      <ZoomOut className="h-4 w-4" />
                    </Button>
                    <span className="text-white min-w-[60px] text-center">
                      {(crop.scale * 100).toFixed(0)}%
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label="Larger"
                      onClick={() => zoom(0.1)}
                      className={OUTLINE_BUTTON}
                    >
                      <ZoomIn className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="flex space-x-3 pt-4">
                  <Button
                    variant="outline"
                    onClick={() => setCrop(defaultCrop(crop.videoWidth, crop.videoHeight))}
                    className={OUTLINE_BUTTON}
                  >
                    <RotateCcw className="h-4 w-4 mr-2" />
                    Reset
                  </Button>
                  <Button
                    onClick={() => onApply(crop)}
                    className="bg-white text-black hover:bg-white/90"
                  >
                    Apply Crop
                  </Button>
                </div>
              </div>
            )}

            <div className="bg-white/5 border border-white/10 rounded-lg p-4">
              <h4 className="text-sm font-medium text-white mb-2">Instructions</h4>
              <ul className="text-xs text-white/70 space-y-1">
                <li>• Adjust the circle position and size to focus on the desired area</li>
                <li>• The circle will be converted to the 25×25 dot matrix display</li>
                <li>• Use scale to zoom in/out of the selected area</li>
                <li>• Click "Apply Crop" to process the video with these settings</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface PixelSliderProps {
  label: string;
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
}

function PixelSlider({ label, value, min = 0, max, onChange }: PixelSliderProps) {
  return (
    <label className="block">
      <span className="block text-sm text-white/70 mb-2">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer slider"
      />
      <span className="text-xs text-white/50">{Math.round(value)}px</span>
    </label>
  );
}

interface CropPreviewProps {
  videoFile: File;
  crop: CropCircle | null;
  onSizeKnown: (width: number, height: number) => void;
}

function CropPreview({ videoFile, crop, onSizeKnown }: CropPreviewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const url = URL.createObjectURL(videoFile);
    video.src = url;
    return () => URL.revokeObjectURL(url);
  }, [videoFile]);

  // Drawn from the same square that FFmpeg cuts out, in video pixels.
  const square = crop && cropSquare(crop);
  const radius = square ? square.size / 2 : 0;

  return (
    <div className="relative border border-white/20 rounded-lg overflow-hidden bg-black flex items-center justify-center w-full aspect-square">
      <video
        ref={videoRef}
        onLoadedMetadata={({ currentTarget }) =>
          onSizeKnown(currentTarget.videoWidth, currentTarget.videoHeight)
        }
        className="size-full object-contain"
        muted
        loop
        autoPlay
        playsInline
      />
      {crop && square && (
        <svg
          viewBox={`0 0 ${crop.videoWidth} ${crop.videoHeight}`}
          className="absolute inset-0 size-full"
        >
          <mask id="crop-circle">
            <rect width="100%" height="100%" fill="white" />
            <circle cx={square.left + radius} cy={square.top + radius} r={radius} fill="black" />
          </mask>
          <rect width="100%" height="100%" fill="rgb(0 0 0 / 0.3)" mask="url(#crop-circle)" />
          <circle
            cx={square.left + radius}
            cy={square.top + radius}
            r={radius}
            fill="none"
            stroke="white"
            strokeWidth="3"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
    </div>
  );
}
