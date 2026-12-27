import { distanceFromCentre } from '../../draw/field';
import { clamp, hash01, soft, TAU, wrap } from '../../draw/math';
import { shadeOfBall } from '../../draw/paths';
import { CENTER, MATRIX_SIZE } from '../../lib/matrix';
import { BASS, BEAT } from '@/lib/audio_detection/hit_detector';
import { defineEffect } from '../effect';
import { choice, count, percent, range, toggle } from '../params';

const LAST = MATRIX_SIZE - 1;
/** Brightness of the glass at a position, 0 outside the lamp. */
const LAMPS: Record<string, (x: number, y: number) => number> = {
  Classic: (x, y) => soft(3.5 + (4.5 * y) / LAST, Math.abs(x - CENTER), 0.8),
  Globe: (x, y) => soft(9, distanceFromCentre(x, y), 0.8),
  None: () => 1
};
const LAMP_SHAPES = Object.values(LAMPS);

export const lavaLamp = defineEffect({
  id: 'lava-lamp',
  name: 'Lava lamp',
  description:
    "Blobs of wax heated by the bass: they rise and merge when it's loud and sink when it's quiet",
  shared: { follow: BASS, fade: 360, curve: 1.3 },
  params: {
    lamp: choice('Lamp', Object.keys(LAMPS)),
    blobs: count('Blobs', 3, 8, 5),
    goo: percent('Gooeyness', 0.5)
  },
  start: (p) => {
    const glass = LAMP_SHAPES[p.lamp];
    const softness = 0.15 + 0.6 * p.goo;
    const blobs = Array.from({ length: p.blobs }, (_, i) => ({
      height: hash01(i, 3),
      speed: 0.5 + hash01(i, 5),
      size: 2.2 + 1.3 * hash01(i, 9)
    }));
    let heat = 0;
    return ({ bass, pulse, frame }, field) => {
      heat += (bass * 1.2 + 0.25 * pulse - heat) * 0.08;
      const placed = blobs.map((blob, i) => {
        blob.height += (heat - 0.35) * 0.006 * blob.speed;
        if (blob.height > 1.1) blob.height = -0.1;
        else if (blob.height < -0.1) blob.height = 1.1;
        return {
          x: CENTER + Math.sin(i * 2.1 + frame * 0.004 * blob.speed) * 3,
          y: LAST * (1 - blob.height),
          area: (blob.size * (1 + 0.25 * pulse)) ** 2
        };
      });
      field.paint(({ col, row }) => {
        const closeness = placed.reduce(
          (sum, { x, y, area }) => sum + area / ((col - x) ** 2 + (row - y) ** 2 + 0.5),
          0
        );
        const wax = clamp((closeness - 1 + softness) / (2 * softness));
        return glass(col, row) * Math.max(0.06, wax * (0.55 + 0.45 * Math.min(heat, 1)));
      });
    };
  }
});

const BALL = { y: CENTER + 1, radius: 7.5 };
const MAX_SPECKS = 6;

export const discoBall = defineEffect({
  id: 'disco-ball',
  name: 'Disco ball',
  description:
    'A turning mirror ball lit from where the music is loudest; tiles sparkle with the treble and specks race round on hits',
  shared: { follow: BEAT, fade: 260 },
  params: {
    tiles: count('Tile size', 1, 3, 2),
    spin: range('Spin', 0, 1, 0.4),
    beams: toggle('Specks round the edge', true),
    sparkle: percent('Sparkle', 0.6, 'music')
  },
  start: (p) => {
    const specks: number[] = [];
    let turned = 0;
    return ({ hit, beats, energy, bass, treble, pulse }, field) => {
      turned += p.spin * (0.01 + 0.03 * energy);
      const lightY = -0.55 * clamp(treble - bass, -1, 1);
      field.area(CENTER, BALL.y, BALL.radius + 1, (x, y) => {
        const [dx, dy] = [(x - CENTER) / BALL.radius, (y - BALL.y) / BALL.radius];
        const shade = shadeOfBall(dx, dy, 1, -0.45, lightY);
        if (Math.hypot(dx, dy) > 1) return 0;
        const depth = Math.sqrt(Math.max(0, 1 - dx * dx - dy * dy));
        const column = ((Math.atan2(dx, depth) + turned * TAU) * 4) / p.tiles;
        const row = (Math.asin(clamp(dy, -1, 1)) * 4) / p.tiles;
        const isGap = wrap(column, 1) < 0.18 || wrap(row, 1) < 0.18;
        const sparkles =
          hash01(Math.floor(column) * 31 + Math.floor(row), beats) >
          1 - 0.25 * p.sparkle * (0.3 + treble);
        const level = (0.2 + 0.75 * shade) * (isGap ? 0.5 : 1) * (0.65 + 0.35 * pulse);
        return level + (sparkles ? pulse : 0);
      });
      field.line(CENTER, 0, CENTER, BALL.y - BALL.radius, 0.25);

      if (!p.beams) return;
      if (hit) specks[beats % MAX_SPECKS] = hash01(beats, 11) * TAU;
      specks.forEach((angle, i) => {
        specks[i] = angle + 0.06;
        const [x, y] = [Math.cos(specks[i]), Math.sin(specks[i])].map((d) => CENTER + d * 11);
        field.dot(x, y, 0.7, 0.5 + 0.5 * pulse);
      });
    };
  }
});
