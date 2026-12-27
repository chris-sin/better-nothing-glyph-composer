import { beatMonitor, peakColumns, spectrum } from './lines';
import { aliveThing, checkerboard, noiseField, strobe } from './patterns';
import { bandRing, pulseRings, radialSpokes, shadeCycle, spinny } from './radial';
import { bassBlobs, energyNebula, peakDetectors, pingPong, trebleSparkles } from './spots';

export const CLASSIC = [
  ...[beatMonitor, pulseRings, aliveThing, spinny, spectrum, radialSpokes],
  ...[bassBlobs, trebleSparkles, peakDetectors, pingPong, checkerboard, shadeCycle],
  ...[bandRing, strobe, noiseField, peakColumns, energyNebula]
];
