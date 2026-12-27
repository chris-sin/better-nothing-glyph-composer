import { kTimeStepMilis } from './consts';

/** Whole frames in `milis`. The small offset absorbs rounding when it is a multiple of a frame. */
export const msToFrame = (milis: number) => Math.floor(milis / kTimeStepMilis + 1e-6);

const pad = (value: number) => String(value).padStart(2, '0');

/** Playback position for display, such as "3.25" or "1:04". */
export function formatSeconds(seconds: number): string {
  const whole = Math.floor(seconds);
  const minutes = Math.floor(whole / 60);
  if (minutes > 0) return `${minutes}:${pad(whole % 60)}`;
  return `${whole}.${pad(Math.floor((seconds - whole) * 100))}`;
}

/** Position for precise work, such as "1:23.4". The small offset absorbs rounding. */
export function formatTenths(seconds: number): string {
  const tenths = Math.floor(seconds * 10 + 1e-6);
  return `${Math.floor(tenths / 600)}:${pad(Math.floor(tenths / 10) % 60)}.${tenths % 10}`;
}

/** Local timestamp for file names. */
export function getDateTime(now = new Date()): string {
  const date = [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join('-');
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()].map(pad).join(':');
  return `${date}@${time}`;
}
