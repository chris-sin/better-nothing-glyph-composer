import { useEffect, useEffectEvent, useState } from 'react';
import { decodeAudio, getPeaks } from '@/lib/audio';
import { showError } from '@/lib/notify';

const kBars = 160;

/** Decodes a song for the trim dialog. Null until it is ready. */
export function useSong(file: File, onFail: () => void) {
  const [song, setSong] = useState<{ buffer: AudioBuffer; peaks: number[] } | null>(null);
  const fail = useEffectEvent((error: unknown) => {
    console.error('Could not decode the audio:', error);
    showError('Could not open this file', 'Your browser cannot play this audio format.', 2500);
    onFail();
  });

  useEffect(() => {
    let isCurrent = true;
    decodeAudio(file)
      .then((buffer) => isCurrent && setSong({ buffer, peaks: getPeaks(buffer, kBars) }))
      .catch((error) => isCurrent && fail(error));
    return () => {
      isCurrent = false;
    };
  }, [file]);

  return song;
}
