import { useEffect } from 'react';
import { getDevice } from '@/lib/devices';
import { isTyping } from '@/lib/keyboard';
import { session } from '@/lib/session';
import { useAppStore } from '@/store';

/** Shorter taps add a block of the usual length, as holding a key that briefly is hard. */
const kMinHold = 120;

/**
 * Keys 1 to 9 stand for the first nine buttons in the side panel, which begin with the lights in
 * order, so key 4 is light 4. While the song plays, the block lasts as
 * long as the key is held, so lights can be played along to the music.
 */
export function useTapRecording(isActive: boolean) {
  const isEnabled = useAppStore((state) => state.settings.isKeyboardGestureEnabled);

  useEffect(() => {
    if (!isActive || !isEnabled) return;
    const held = new Map<string, number>();

    const onKeyDown = (e: KeyboardEvent) => {
      if (!/^Digit[1-9]$/.test(e.code) || e.repeat || isTyping(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      held.set(e.code, session.audioPosition);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const start = held.get(e.code);
      if (start === undefined) return;
      held.delete(e.code);
      const { phoneModel, settings, fillZones } = useAppStore.getState();
      const button = getDevice(phoneModel).zoneButtons[Number(e.code.slice(-1)) - 1];
      if (!button) return;
      const length = session.audioPosition - start;
      fillZones(
        button.from,
        button.to,
        start,
        length >= kMinHold ? length : settings.newBlockDuration
      );
    };
    const onBlur = () => held.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [isActive, isEnabled]);
}
