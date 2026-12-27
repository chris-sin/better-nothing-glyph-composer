import { lateTrain, nightDrive, traffic } from './journeys';
import { apartments, neonSign, radioTower, searchlights } from './landmarks';
import { nightCity, nightCity2 } from './towers';

export const CITY = [
  ...[nightCity, nightCity2, nightDrive, lateTrain, searchlights],
  ...[traffic, apartments, radioTower, neonSign]
];
