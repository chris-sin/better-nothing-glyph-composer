import type { MatrixDeviceId, TimelineDeviceId } from '@/lib/devices';
import type { MatrixPhoneDrawing, PhoneDrawing } from '../shapes';
import { phone1, phone1With15Zones } from './phone_1';
import { phone2 } from './phone_2';
import { phone2a, phone2aPlus } from './phone_2a';
import { phone3 } from './phone_3';
import { phone3a } from './phone_3a';
import { phone4a, phone4aWithRed } from './phone_4a';
import { phone4aPro } from './phone_4a_pro';
import { phone4b } from './phone_4b';

export const kMatrixDrawings: Record<MatrixDeviceId, MatrixPhoneDrawing> = {
  NP3: phone3,
  NP4a_Pro: phone4aPro
};

export const kDrawings: Record<TimelineDeviceId, PhoneDrawing> = {
  NP1: phone1,
  NP1_15: phone1With15Zones,
  NP2: phone2,
  NP2a: phone2a,
  NP2a_Plus: phone2aPlus,
  NP3a: phone3a,
  NP4a: phone4a,
  NP4a_7: phone4aWithRed,
  NP4b: phone4b
};
