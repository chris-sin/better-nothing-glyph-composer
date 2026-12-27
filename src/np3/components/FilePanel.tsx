import { Upload } from 'lucide-react';
import type { ChangeEvent } from 'react';
import type { JobProgress } from '../hooks/useJob';
import type { Media } from '../lib/media';
import ProgressBar from './ProgressBar';

interface FilePanelProps {
  media: Media | null;
  progress: JobProgress | null;
  onOpenFile: (file: File) => void;
}

const describeCrop = ({ x, y, radius, scale }: { [key: string]: number }) =>
  `Crop: X ${Math.round(x)}px, Y ${Math.round(y)}px, radius ${Math.round(radius * scale)}px`;

export default function FilePanel({ media, progress, onOpenFile }: FilePanelProps) {
  const handleChange = ({ target }: ChangeEvent<HTMLInputElement>) => {
    const file = target.files?.[0];
    // Without this, choosing the same file again would not trigger a change.
    target.value = '';
    if (file) onOpenFile(file);
  };

  return (
    <div className="mb-8 p-6 sm:p-8 glass-effect rounded-2xl hover:bg-white/10 hover:border-white/20 transition-all duration-300 shadow-2xl">
      <h3 className="text-lg sm:text-xl lg:text-2xl font-semibold mb-6 text-center font-[ndot] tracking-wider uppercase">
        Select Video/Audio
      </h3>
      {media ? (
        <div className="text-center text-sm sm:text-base text-white/70 font-mono">
          <p>
            {media.kind === 'audio' ? 'Audio' : 'Video'}: {media.frames.length} frames,{' '}
            {(media.durationMs / 1000).toFixed(1)}s
          </p>
          <p>Display: {media.frames.length} frames at 60Hz</p>
          {media.kind === 'video' && (
            <p className="text-white/50">{describeCrop({ ...media.crop })}</p>
          )}
        </div>
      ) : (
        <div className="text-center">
          <input
            type="file"
            accept="video/*,audio/*"
            onChange={handleChange}
            className="hidden"
            id="video-upload"
            disabled={progress !== null}
          />
          <label
            htmlFor="video-upload"
            className={`inline-flex items-center px-6 py-3 border border-white/20 rounded-xl cursor-pointer hover:bg-white/10 hover:border-white/40 transition-all duration-300 button-hover ${
              progress ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <Upload className="h-5 w-5 mr-3" />
            {progress ? 'Processing...' : 'Upload Video/Audio'}
          </label>
        </div>
      )}
      {progress && (
        <div className="mt-6">
          <ProgressBar {...progress} />
        </div>
      )}
    </div>
  );
}
