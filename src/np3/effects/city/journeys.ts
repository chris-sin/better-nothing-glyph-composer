import { hash01, Spring } from '../../draw/math';
import { CENTER, MATRIX_SIZE } from '../../lib/matrix';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import { defineEffect } from '../effect';
import { count, percent, range, toggle } from '../params';
import { createSkyline } from './skyline';

const LAST = MATRIX_SIZE - 1;
const speed = range('Speed', 0.3, 2, 1);

export const nightDrive = defineEffect({
  id: 'night-drive',
  name: 'Night drive',
  description:
    'A road into the city at night: lane lines rush at you with the beat, street lamps fly past and the car ahead brakes on the kick',
  shared: { follow: BEAT, fade: 260, curve: 1.15 },
  params: {
    speed,
    lamps: toggle('Street lamps', true),
    car: toggle('Car ahead', true)
  },
  start: (p) => {
    const drawCity = createSkyline(3, 7);
    const horizon = 10;
    const depth = MATRIX_SIZE - horizon;
    let travelled = 0;
    return (music, field) => {
      const { energy, pulse, bass } = music;
      drawCity(field, music, {
        ground: horizon,
        tallest: 7,
        reaction: 0.7,
        body: 0.16,
        windows: 0.45 + 0.45 * pulse,
        roof: 0.4
      });
      travelled += p.speed * (0.015 + 0.03 * energy + 0.08 * pulse);
      for (const side of [-1, 1]) {
        field.line(CENTER + side, horizon + 1, CENTER + side * 15, MATRIX_SIZE, 0.3);
      }
      for (let i = 0; i < 5; i++) {
        const near = ((i + travelled) % 5) / 5;
        const [from, to] = [near, Math.min(1, near + 0.09)].map((d) => horizon + depth * d * d);
        field.line(CENTER, from, CENTER, to, 0.3 + 0.6 * near, 0.6 + 1.3 * near);
      }
      for (const side of [-1, 1]) {
        for (let i = 0; p.lamps && i < 3; i++) {
          const near = ((i + travelled * 0.6) % 3) / 3;
          const y = horizon + depth * near * near - 5 * near;
          field.dot(CENTER + side * (1 + 12 * near * near), y, 0.3 + 1.1 * near, 0.3 + 0.6 * near);
        }
        if (p.car) {
          field.dot(CENTER + side * 1.8, horizon + 4.5, 0.7, 0.35 + 0.65 * Math.max(bass, pulse));
        }
      }
    };
  }
});

const WINDOW = { from: 3.5, to: 20.5 };
const POST_GAP = 10;

export const lateTrain = defineEffect({
  id: 'late-train',
  name: 'Late train',
  description:
    'The city at night from a train window: far towers drift by, near posts streak past and the carriage rocks on the beat',
  shared: { follow: BEAT, fade: 260, curve: 1.15 },
  params: {
    speed,
    window: toggle('Window frame', true),
    rock: percent('Rock on beats', 0.6, 'music')
  },
  start: (p) => {
    const drawCity = createSkyline(3, 11);
    const rock = new Spring(0, 0.12, 0.75);
    let travelled = 0;
    return (music, field) => {
      const { hit, energy, pulse } = music;
      travelled += p.speed * (0.15 + 0.35 * energy + 0.8 * pulse);
      if (hit) rock.kick(0.7 * p.rock);
      const dy = rock.step();
      drawCity(field, music, {
        ground: 17 + dy,
        tallest: 10,
        reaction: 0.8,
        body: 0.15,
        windows: 0.45 + 0.5 * pulse,
        roof: 0.45,
        offset: travelled * 0.3
      });
      field.line(0, 18.5 + dy, LAST, 18.5 + dy, 0.25);
      for (let i = 0; i <= 3; i++) {
        const x = i * POST_GAP - ((travelled * 1.5) % POST_GAP);
        field.line(x, 5 + dy, x, 21 + dy, 0.2 + 0.35 * pulse, 0.8);
        field.line(x, 7 + dy, x + 2.5 * p.speed, 7 + dy, 0.25);
      }
      if (!p.window) return;
      const isOutside = (at: number) => at < WINDOW.from || at > WINDOW.to;
      field.paint(({ col, row }) => (isOutside(col) || isOutside(row) ? 0 : field.get(col, row)));
      field.outline(WINDOW.from, WINDOW.from, WINDOW.to, WINDOW.to, 0.4);
    };
  }
});

export const traffic = defineEffect({
  id: 'traffic',
  name: 'Traffic',
  description:
    'A city grid seen from above: cars stream along the streets, stop at red and go again when the lights change on the beat',
  shared: { follow: BEAT, fade: 260, curve: 1.1 },
  params: {
    blocks: count('Blocks', 2, 4, 3),
    cars: count('Cars', 4, 16, 10),
    trails: toggle('Tail lights', true)
  },
  start: (p) => {
    const streets = Array.from({ length: p.blocks - 1 }, (_, i) =>
      Math.floor(((i + 1) * MATRIX_SIZE) / p.blocks)
    );
    const cars = Array.from({ length: p.cars }, (_, i) => ({
      isAcross: i % 2 === 0,
      street: streets[Math.min(Math.floor(hash01(i, 1, 5) * streets.length), streets.length - 1)],
      direction: hash01(i, 2, 5) < 0.5 ? 1 : -1,
      position: hash01(i, 3, 5) * MATRIX_SIZE
    }));
    return ({ beats, energy, pulse }, field) => {
      for (const street of streets) {
        field.line(street, 0, street, LAST, 0.15, 2);
        field.line(0, street, LAST, street, 0.15, 2);
        for (const other of streets) field.dot(street, other, 0.7, 0.15 + 0.6 * pulse);
      }
      const isGreenAcross = Math.floor(beats / 2) % 2 === 0;
      for (const car of cars) {
        const { isAcross, street, direction } = car;
        const mustStop =
          isAcross !== isGreenAcross &&
          streets.some((crossing) => {
            const ahead = (crossing - car.position) * direction;
            return ahead >= 1 && ahead <= 2.2;
          });
        if (!mustStop) car.position += (0.06 + 0.15 * energy + 0.45 * pulse) * direction;

        // Cars that leave the round matrix come back on the other side.
        const lane = street + direction;
        const reach = Math.sqrt(Math.max(0, CENTER ** 2 - (lane - CENTER) ** 2)) + 1;
        if (car.position > CENTER + reach) car.position = CENTER - reach;
        else if (car.position < CENTER - reach) car.position = CENTER + reach;

        const drawAt = (position: number, radius: number, level: number) =>
          isAcross
            ? field.dot(position, lane, radius, level)
            : field.dot(lane, position, radius, level);
        drawAt(car.position, 0.45, 1);
        if (p.trails) drawAt(car.position - 1.5 * direction, 0.3, 0.45);
      }
    };
  }
});
