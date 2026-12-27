import type { Field } from '../../draw/field';
import { clamp, ringAt, sampleAt, Spring, TAU } from '../../draw/math';
import { drawSprite } from '../../draw/pixel_art';
import { glyphOf } from '../../draw/pixel_font';
import { drawRecord } from '../../draw/record';
import { CENTER, FPS } from '../../lib/matrix';
import { BASS, BEAT } from '@/lib/audio_detection/hit_detector';
import { defineEffect } from '../effect';
import { choice, count, percent, range, toggle } from '../params';
import { createRecordSpin, recordParams } from '../record_spin';

export const turntable = defineEffect({
  id: 'turntable',
  name: 'Turntable',
  description:
    'A spinning record whose grooves light with the spectrum; every beat jogs it back like a scratch',
  shared: { follow: BEAT, fade: 240, curve: 1.2 },
  params: {
    ...recordParams,
    arm: toggle('Tonearm', true),
    rim: toggle('Outline', true),
    grooves: toggle('Grooves follow the music', true, 'music')
  },
  start: (p) => {
    const spin = createRecordSpin(p);
    return (music, field) => {
      const { pulse, bands, frame } = music;
      drawRecord(field, {
        turns: spin(music),
        grooveLevel: (groove) =>
          (0.6 + 0.4 * pulse) * (p.grooves ? 0.45 + 0.55 * sampleAt(bands, groove / 4) : 1),
        shine: 0.7 + 0.3 * pulse,
        arm: p.arm ? 0.35 + 0.08 * pulse : undefined,
        rim: p.rim ? (90 + 120 * pulse) / 255 : 0,
        seconds: frame / FPS
      });
    };
  }
});

const TAPE_SIDE_FRAMES = 40 * FPS;

export const mixtape = defineEffect({
  id: 'mixtape',
  name: 'Mixtape',
  description:
    'A cassette: the reels turn with the music, the tape winds across and the tape turns over from side A to B',
  shared: { follow: BEAT, fade: 220 },
  params: {
    speed: range('Reel speed', 0.2, 2, 1),
    spokes: count('Spokes', 2, 6, 3),
    wobble: percent('Wobble on beats', 0.6, 'music')
  },
  start: (p) => {
    const shake = new Spring(0, 0.2, 0.7);
    let turned = 0;
    return ({ hit, energy, pulse, frame }, field) => {
      if (hit) shake.kick(0.35 * p.wobble);
      const cy = CENTER + shake.step();
      turned += p.speed * (0.02 + 0.08 * energy) * 2;
      const beat = 0.5 + 0.5 * pulse;

      field.area(CENTER, cy, 11, (x, y) => {
        const cornerX = Math.max(Math.abs(x - CENTER) - 7.5, 0);
        const cornerY = Math.max(Math.abs(y - cy) - 4, 0);
        return 0.55 * beat * ringAt(Math.hypot(cornerX, cornerY), 2, 0.9);
      });

      const wound = (frame / TAPE_SIDE_FRAMES) % 1;
      for (const side of [-1, 1]) {
        const [x, y] = [CENTER + side * 4.2, cy + 1];
        field.ring(x, y, 1.6 + 1.4 * (side < 0 ? 1 - wound : wound), 0.35 + 0.35 * energy);
        for (let spoke = 0; spoke < p.spokes; spoke++) {
          const angle = turned * side + (spoke * TAU) / p.spokes;
          field.line(x, y, x + Math.cos(angle) * 1.3, y + Math.sin(angle) * 1.3, 0.7 * beat);
        }
      }
      field.line(CENTER - 4.2, cy + 3.4, CENTER + 4.2, cy + 3.4, 0.3 + 0.4 * energy);
      const side = glyphOf(Math.floor(frame / TAPE_SIDE_FRAMES) % 2 === 0 ? 'A' : 'B');
      drawSprite(field, side, 11, Math.trunc(cy - 4.6), (120 + 120 * beat) / 255);
    };
  }
});

const SCALE_ANGLE = Math.PI * 0.62;
const SCALE_MARKS = 10;
const HOT_MARK = 7;

function drawMeter(
  field: Field,
  { x, y, radius, level }: { x: number; y: number; radius: number; level: number },
  pulse: number,
  hasScale: boolean
): void {
  const angleOf = (at: number) => -Math.PI / 2 - SCALE_ANGLE / 2 + SCALE_ANGLE * at;
  for (let mark = 0; hasScale && mark <= SCALE_MARKS; mark++) {
    const angle = angleOf(mark / SCALE_MARKS);
    const isReached = level > (mark - 0.5) / SCALE_MARKS;
    const brightness = mark >= HOT_MARK ? (isReached ? 0.85 : 0.25) : 0.3;
    const [markX, markY] = [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
    field.dot(markX, markY, 0.35, brightness * (0.6 + 0.4 * pulse), 0.7);
  }
  const needle = angleOf(clamp(level, -0.05, 1.08));
  const length = radius - 1.2;
  field.line(x, y, x + Math.cos(needle) * length, y + Math.sin(needle) * length, 0.9, 1.1);
  field.dot(x, y, 0.9, 0.7);
}

export const vuMeter = defineEffect({
  id: 'vu-meter',
  name: 'VU meter',
  description:
    'A hi-fi needle meter: it overshoots on every hit and settles; the red zone glows when the music peaks',
  shared: { follow: BEAT, fade: 300, curve: 1.1 },
  params: {
    meters: choice('Meters', ['One', 'Bass and treble']),
    weight: percent('Needle weight', 0.5),
    ticks: toggle('Scale', true),
    kick: percent('Kick on hits', 0.6, 'music')
  },
  start: (p) => {
    const meters = p.meters
      ? [
          { x: CENTER - 5.5, y: CENTER + 3.5, radius: 6 },
          { x: CENTER + 5.5, y: CENTER + 3.5, radius: 6 }
        ]
      : [{ x: CENTER, y: CENTER + 7, radius: 12.5 }];
    const needles = meters.map(() => new Spring(0, 0.04 + 0.16 * (1 - p.weight), 0.78));
    return ({ hit, pulse, energy, drive, bass, treble }, field) => {
      const levels = p.meters ? [bass, treble] : [Math.max(energy, drive)];
      needles.forEach((needle, i) => {
        needle.target = levels[i];
        if (hit) needle.kick(0.12 * p.kick);
        drawMeter(field, { ...meters[i], level: needle.step() }, pulse, Boolean(p.ticks));
      });
      const lamp = 0.15 + 0.85 * pulse * Math.max(energy, 0.4);
      field.dot(CENTER + 7.5, CENTER - 6.5, 1, lamp);
    };
  }
});

const [LEFT, RIGHT, TOP, BOTTOM] = [2, 22, 8, 18.5];

export const boombox = defineEffect({
  id: 'boombox',
  name: 'Boombox',
  description:
    "A 90s boombox: its two speakers pump with the bass and the tape deck's meters dance between them",
  shared: { follow: BASS, fade: 220, curve: 1.15 },
  params: {
    pump: percent('Speaker pump', 0.7, 'music'),
    handle: toggle('Handle', true),
    meters: toggle('Meters', true)
  },
  start: (p) => {
    const speakers = [
      { x: 7, side: -1, cone: new Spring(0, 0.25, 0.6) },
      { x: 17, side: 1, cone: new Spring(0, 0.25, 0.6) }
    ];
    return ({ hit, pulse, bass, pan, bands }, field) => {
      field.outline(LEFT, TOP, RIGHT, BOTTOM, 0.35);
      if (p.handle) {
        field.path(
          [
            [6, TOP],
            [7.5, 4.5],
            [16.5, 4.5],
            [18, TOP]
          ],
          0.3
        );
      }
      for (const { x, side, cone } of speakers) {
        cone.target = p.pump * bass * (1 + side * pan);
        if (hit) cone.kick(0.5 * p.pump);
        const push = clamp(cone.step(), -0.5, 1.5);
        field.ring(x, 13.5, 3 + 0.9 * push, 0.45 + 0.45 * pulse);
        field.dot(x, 13.5, 0.8 * (1 + 0.6 * push), 0.5 + 0.4 * bass);
      }
      for (let i = 0; p.meters && i < 3; i++) {
        const [x, bottom] = [CENTER - 1 + i, BOTTOM - 1.5];
        field.line(x, bottom, x, bottom - 5 * sampleAt(bands, 0.15 + 0.35 * i), 0.6, 0.8);
      }
    };
  }
});
