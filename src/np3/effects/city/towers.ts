import { clamp, createSteadyRounding, hash01, sampleAt } from '../../draw/math';
import { art, cutRect, drawSprite, fillRect } from '../../draw/pixel_art';
import { CENTER, MATRIX_SIZE } from '../../lib/matrix';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import { defineEffect } from '../effect';
import { count, toggle } from '../params';

const LAST = MATRIX_SIZE - 1;
const shared = { follow: BEAT, fade: 280, curve: 1.2 };
const extras = {
  moon: toggle('Moon', true),
  train: toggle('Train on the beat', true, 'music')
};

export const nightCity = defineEffect({
  id: 'night-city',
  name: 'Night city',
  description:
    'A skyline where every building is a part of the music: windows flicker with the treble and a train runs past on the beat',
  shared,
  params: { buildings: count('Buildings', 5, 10, 7), ...extras },
  start: (p) => {
    const ground = LAST - 3;
    const heights = Array<number>(p.buildings).fill(0);
    const edgeOf = (building: number) => Math.floor((building * MATRIX_SIZE) / p.buildings);
    let train = -100;
    return ({ hit, beats, bands, pulse, treble, frame }, field) => {
      if (p.moon) field.dot(CENTER - 5, 5, 2, 0.35);
      heights.forEach((height, building) => {
        const level = sampleAt(bands, building / (p.buildings - 1));
        heights[building] += (3 + 9 * level + 3 * pulse - height) * 0.35;
        const top = Math.floor(ground - heights[building]);
        for (let x = edgeOf(building); x < edgeOf(building + 1) - 1; x++) {
          for (let y = top; y <= ground; y++) {
            const isWindow =
              (x + y) % 2 === 0 && hash01(x * 7 + y, Math.floor(frame / 6)) < 0.25 + 0.6 * treble;
            field.put(x, y, y === top ? 0.4 + 0.6 * pulse : isWindow ? 0.3 + 0.5 * pulse : 0.1);
          }
        }
      });
      field.line(0, ground + 1, LAST, ground + 1, 0.3);

      if (!p.train) return;
      if (hit && beats % 4 === 0 && train > MATRIX_SIZE + 10) train = -9;
      if (train < MATRIX_SIZE + 12) train += 0.9;
      for (let car = 0; car < 3; car++) {
        const x = train + car * 3.2;
        field.line(x, ground + 2.5, x + 2.4, ground + 2.5, 0.8, 1.6);
      }
    };
  }
});

/** Widths of 3 to 6 towers, which stand one dark column apart. */
const TOWER_WIDTHS = [
  [7, 9, 7],
  [5, 7, 5, 5],
  [5, 3, 5, 3, 5],
  [3, 3, 5, 3, 3, 3]
];
/** Lower on the right, to leave room for the moon. */
const TOWER_HEIGHTS = [10, 14, 8, 6, 8, 5];
const MOON = art(`
  ..###..
  .###...
  ###....
  ###....
  ###...#
  .#####.
  ..###..
`);
const DIM = 100 / 255;
const CAR_LENGTH = 5;

export const nightCity2 = defineEffect({
  id: 'night-city-2',
  name: 'Night city 2',
  description:
    'Dark towers under the moon: each lights its windows, floor by floor, with its part of the music, and a train runs past on the beat',
  shared,
  params: { buildings: count('Buildings', 3, 6, 5), ...extras },
  start: (p) => {
    const ground = LAST - 3 - (p.train ? 2 : 0);
    const widths = TOWER_WIDTHS[p.buildings - 3];
    const totalWidth = widths.reduce((sum, width) => sum + width + 1, -1);
    let nextX = Math.floor((MATRIX_SIZE - totalWidth) / 2);
    const towers = widths.map((width, i) => {
      const x = nextX;
      nextX += width + 1;
      return { x, width, height: TOWER_HEIGHTS[i], round: createSteadyRounding() };
    });
    let train = 100;

    return ({ hit, beats, bands, pulse, treble, frame }, field) => {
      if (p.moon) drawSprite(field, MOON, 14, 2, 190 / 255);
      towers.forEach(({ x, width, height, round }, i) => {
        const top = ground - height + 1;
        fillRect(field, x, top, width, height, DIM);
        if (i === 1) fillRect(field, x + (width - 1) / 2, top - 2, 1, 2, 0.4 + 0.6 * pulse);
        const floors = Math.floor(height / 2);
        const lit = clamp(round(floors * sampleAt(bands, i / (widths.length - 1))), 1, floors);
        for (let floor = 0; floor < floors; floor++) {
          for (let windowX = x + 1; windowX < x + width - 1; windowX += 2) {
            const y = ground - 1 - 2 * floor;
            const isOn =
              floor < lit && hash01(windowX * 31 + floor, Math.floor(frame / 20)) >= 0.4 * treble;
            if (isOn) field.put(windowX, y, 0.7 + 0.3 * pulse);
            else cutRect(field, windowX, y, 1);
          }
        }
      });

      if (!p.train) return;
      if (hit && beats % 4 === 0 && train > MATRIX_SIZE) train = -3 * (CAR_LENGTH + 1);
      if (train <= MATRIX_SIZE) train += 0.5;
      for (let car = 0; car < 3; car++) {
        fillRect(field, Math.floor(train) + car * (CAR_LENGTH + 1), ground + 2, CAR_LENGTH, 2, 1);
      }
    };
  }
});
