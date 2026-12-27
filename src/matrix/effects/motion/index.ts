import { defineRain } from '../rain_effect';
import { balance, opArt, trace } from './flows';
import { halo, radar, scanner } from './sweeps';
import { warpStars, warpStreaks, wormhole } from './warp';

const rain = defineRain({
  id: 'rain',
  name: 'Rain',
  description: 'Drops stream down every column, each following its own part of the music',
  asLetters: false,
  followsBands: true
});

export const MOTION = [
  ...[radar, scanner, halo, warpStars, warpStreaks, wormhole],
  ...[trace, opArt, balance, rain]
];
