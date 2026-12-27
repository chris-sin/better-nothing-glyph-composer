import { useCallback, useEffect, useRef, useState } from 'react';
import type { JobContext } from '../lib/media';

export interface JobProgress {
  percent: number;
  label: string;
}

/**
 * Runs one long job at a time. Starting a new one or calling `cancel` aborts the previous one,
 * whose result is then ignored.
 */
export function useJob() {
  const [progress, setProgress] = useState<JobProgress | null>(null);
  const current = useRef<AbortController | null>(null);

  const cancel = useCallback(() => {
    current.current?.abort();
    current.current = null;
    setProgress(null);
  }, []);

  useEffect(() => () => current.current?.abort(), []);

  /** `onError` is not called for jobs that were cancelled. */
  const run = useCallback(
    async (job: (context: JobContext) => Promise<void>, onError: (error: unknown) => void) => {
      current.current?.abort();
      const controller = new AbortController();
      const { signal } = controller;
      current.current = controller;
      setProgress({ percent: 0, label: 'Getting ready' });
      try {
        await job({
          signal,
          report: (percent, label) => {
            if (!signal.aborted) setProgress({ percent, label });
          }
        });
      } catch (error) {
        if (!signal.aborted) onError(error);
      } finally {
        if (current.current === controller) {
          current.current = null;
          setProgress(null);
        }
      }
    },
    []
  );

  return { progress, run, cancel };
}
