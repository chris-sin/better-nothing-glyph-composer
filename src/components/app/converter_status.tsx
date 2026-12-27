import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import ffmpegService from '@/lib/ffmpeg_service';

/** Downloads the audio converter in the background, and offers a retry if that fails. */
export function ConverterStatus() {
  const [hasFailed, setHasFailed] = useState(false);

  const load = useCallback(() => {
    ffmpegService.load().catch((error) => {
      console.error('Could not load FFmpeg:', error);
      setHasFailed(true);
    });
  }, []);
  useEffect(load, [load]);

  if (!hasFailed) return null;
  return (
    <div role="alert" className="flex items-center gap-3 border-b bg-signal/15 px-4.5 py-3">
      <p className="flex-1 text-[13px] leading-snug">
        Could not download the audio converter, which exporting needs. Check your connection.
      </p>
      <Button
        size="sm"
        onClick={() => {
          setHasFailed(false);
          load();
        }}
      >
        Try again
      </Button>
    </div>
  );
}
