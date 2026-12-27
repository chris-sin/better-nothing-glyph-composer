import { useState } from 'react';
import { kAutoStyles, makeShow } from '@/auto_gen';
import { showError, showInfo } from '@/lib/notify';
import { session } from '@/lib/session';
import { countBlocks, useAppStore } from '@/store';
import { getAutoGroups, getAutoValues } from '@/store/auto';

/** Lets the browser show that work has begun, because measuring the song keeps it busy. */
const nextPaint = () => new Promise((resolve) => setTimeout(resolve, 30));

/** Makes a light show with the settings of the Auto tab. */
export function useAutoRun() {
  const [isRunning, setIsRunning] = useState(false);

  const run = async () => {
    const state = useAppStore.getState();
    const { auto, items, audioDuration, phoneModel, settings } = state;
    const { audioUrl } = session;
    if (!audioUrl) return;
    const style = kAutoStyles[auto.style];

    setIsRunning(true);
    await nextPaint();
    try {
      const made = await makeShow({
        audioUrl,
        audioDuration,
        style,
        values: getAutoValues(auto),
        ledGroups: getAutoGroups(state),
        items,
        span: auto.span ?? [0, audioDuration],
        beat: { bpm: settings.bpm, offset: settings.beatOffset }
      });
      // The song, the phone or the blocks may have changed in the meantime.
      const now = useAppStore.getState();
      if (session.audioUrl !== audioUrl || now.phoneModel !== phoneModel) return;
      if (now.items !== items) {
        showError('Nothing was added', 'The blocks changed while the show was made. Try again.');
      } else if (made) {
        now.commit(made, `Make ${style.name}`);
        if (countBlocks(items) > 0)
          showInfo('Light show made', 'Undo brings back what was there.', 2000);
      } else {
        showError('Nothing to light up', 'Raise the sensitivity, or choose another sound or part.');
      }
    } catch (error) {
      console.error('Could not make a light show:', error);
      showError('Could not make a light show', 'The song could not be read.');
    } finally {
      setIsRunning(false);
    }
  };

  return { run, isRunning };
}
