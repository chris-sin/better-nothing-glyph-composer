import { Spring } from '../draw/math';
import { FPS } from '../lib/matrix';
import type { MusicPulse } from '../sync/music_pulse';
import { choice, percent } from './params';

const RPM = [33.3, 45, 78];

export const recordParams = {
  rpm: choice('Speed', ['33', '45', '78', 'Tempo'], 1),
  scratch: percent('Scratch on beats', 0.5, 'music')
};

/** Returns the turns of a record so far. Beats jog it back, like a scratch. */
export function createRecordSpin({ rpm, scratch }: { rpm: number; scratch: number }) {
  const jog = new Spring(0, 0.12, 0.72);
  let turns = 0;
  return ({ hit, bpm }: MusicPulse): number => {
    if (hit) jog.kick(-0.05 * scratch);
    jog.step();
    // At the song's tempo, 120 beats per minute turn at 45 rpm.
    turns += (RPM[rpm] ?? bpm * 0.375) / 60 / FPS + jog.speed;
    return turns;
  };
}
