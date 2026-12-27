import { boombox, mixtape, turntable, vuMeter } from './hifi';
import { discoBall, lavaLamp } from './lamps';
import { channelSurf, oscilloscope, screensaver, wireframe } from './screens';
import { sunsetDrive, synthwaveSun } from './sunset';

export const RETRO = [
  ...[turntable, mixtape, vuMeter, synthwaveSun, sunsetDrive, lavaLamp],
  ...[discoBall, oscilloscope, wireframe, boombox, channelSurf, screensaver]
];
