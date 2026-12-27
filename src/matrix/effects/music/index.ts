import * as shapes from './shapes';
import * as textures from './textures';

const { dotGalaxy, glyphBurst, roseWindow, mirrorBars, bassBloom, ripple, dotEq, slant } = shapes;
const { halftone, nightSky, glitch, fizz } = textures;

export const MUSIC = [
  ...[dotGalaxy, glyphBurst, roseWindow, mirrorBars, bassBloom, ripple],
  ...[dotEq, halftone, nightSky, glitch, slant, fizz]
];
