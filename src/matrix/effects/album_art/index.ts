import { COVER_STYLES } from '../../draw/cover';
import type { Field } from '../../draw/field';
import { hash01, ringAt, sampleAt, Spring, TAU } from '../../draw/math';
import { GROOVES } from '../../draw/record';
import { CENTER, MATRIX_SIZE, PIXELS } from '../../lib/matrix';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import type { MusicPulse } from '../../sync/music_pulse';
import { defineEffect, type Effect } from '../effect';
import {
  choice,
  count,
  type EffectParam,
  type EffectParams,
  percent,
  range,
  toggle
} from '../params';
import { createRecordSpin, recordParams } from '../record_spin';

interface CoverEffect<Name extends string> extends Pick<Effect, 'id' | 'name' | 'description'> {
  fade: number;
  params: Record<Name, EffectParam>;
  /** `cover` gives the brightness of the album art at a pixel position. */
  start: (
    params: EffectParams<Name>,
    cover: (x: number, y: number) => number
  ) => (music: MusicPulse, field: Field) => void;
}

const defineCoverEffect = <Name extends string>({
  fade,
  params,
  start,
  ...effect
}: CoverEffect<Name>): Effect =>
  defineEffect({
    ...effect,
    shows: 'cover',
    shared: { follow: BEAT, fade },
    params: {
      ...(params as Record<string, EffectParam>),
      coverStyle: choice('Style', COVER_STYLES, 0)
    },
    start: (all, { cover }) =>
      start(all as EffectParams<Name>, (x, y) =>
        cover((x - CENTER) / CENTER, (y - CENTER) / CENTER, all.coverStyle)
      )
  });

const coverPulse = defineCoverEffect({
  id: 'cover-pulse',
  name: 'Cover pulse',
  description:
    "The song's cover zooms in on every kick, and every few beats a ring of light runs out through it",
  fade: 240,
  params: {
    zoom: percent('Zoom on beats', 0.6, 'music'),
    rings: toggle('Rings on the beat', true, 'music')
  },
  start: ({ zoom, rings }, cover) => {
    const size = new Spring(1, 0.2, 0.7);
    const reach = CENTER + 2;
    let radii: number[] = [];
    return ({ hit, beats, pulse }, field) => {
      if (hit) size.kick(0.12 * zoom);
      if (hit && rings && beats % 4 === 0) radii.push(0);
      const scale = size.step();
      radii = radii.map((radius) => radius + 0.45).filter((radius) => radius < reach);
      field.paint(({ col, row, distance }) => {
        const [x, y] = [col, row].map((at) => CENTER + (at - CENTER) / scale);
        const ringLevels = radii.map(
          (radius) => ringAt(distance, radius, 1.6) * (1 - radius / reach)
        );
        return Math.max(cover(x, y) * (0.5 + 0.5 * pulse), ...ringLevels);
      });
    };
  }
});

const coverSpin = defineCoverEffect({
  id: 'cover-spin',
  name: 'Cover spin',
  description:
    "The song's cover pressed into a record that turns with the music; every beat jogs it back",
  fade: 240,
  params: { ...recordParams, grooves: toggle('Grooves', true) },
  start: (params, cover) => {
    const spin = createRecordSpin(params);
    const shine = PIXELS.map(({ distance }) =>
      params.grooves
        ? GROOVES.reduce((level, radius) => level * (1 - 0.55 * ringAt(distance, radius, 0.5)), 1)
        : 1
    );
    return (music, field) => {
      const turned = spin(music) * TAU;
      field.paint(({ col, row, distance, angle }) => {
        if (distance < 0.8) return 0;
        const [x, y] = [Math.cos(angle - turned), Math.sin(angle - turned)].map(
          (direction) => CENTER + direction * distance
        );
        return cover(x, y) * shine[row * MATRIX_SIZE + col] * (0.55 + 0.45 * music.pulse);
      });
    };
  }
});

const coverTiles = defineCoverEffect({
  id: 'cover-tiles',
  name: 'Cover tiles',
  description:
    'The cover in tiles, each lit by its own part of the music; every hit pops a few forward',
  fade: 260,
  params: {
    tile: count('Tile size', 2, 6, 4),
    gaps: toggle('Gaps between tiles', true),
    pop: percent('Pop on hits', 0.6, 'music')
  },
  start:
    ({ tile, gaps, pop }, cover) =>
    ({ bands, beats, pulse }, field) =>
      field.paint(({ col, row }) => {
        if (gaps && (col % tile === tile - 1 || row % tile === tile - 1)) return 0;
        const id = Math.floor(row / tile) * 64 + Math.floor(col / tile);
        const popped = hash01(id, beats) < 0.25 * pop ? 0.6 * pulse : 0;
        return cover(col, row) * (0.3 + 0.5 * sampleAt(bands, hash01(id, 5)) + popped);
      })
});

const RIPPLE_FRAMES = 90;

const coverRipple = defineCoverEffect({
  id: 'cover-ripple',
  name: 'Cover ripple',
  description:
    'Every hit drops into the cover like a stone into water, and ripples bend the picture as they spread',
  fade: 260,
  params: {
    depth: range('Ripple depth', 0.2, 1.5, 0.8),
    centre: toggle('From the middle', false)
  },
  start: ({ depth, centre }, cover) => {
    let drops: { x: number; y: number; age: number }[] = [];
    return ({ hit, beats, pulse }, field) => {
      if (hit) {
        const [x, y] = [1, 2].map((seed) =>
          centre ? CENTER : CENTER + (hash01(beats, seed) - 0.5) * CENTER
        );
        drops = [...drops.slice(-3), { x, y, age: 0 }];
      }
      for (const drop of drops) drop.age++;
      drops = drops.filter(({ age }) => age <= RIPPLE_FRAMES);
      field.paint(({ col, row }) => {
        let [x, y, glint] = [col, row, 0];
        for (const drop of drops) {
          const [dx, dy] = [col - drop.x, row - drop.y];
          const distance = Math.hypot(dx, dy) + 1e-6;
          const fromFront = distance - drop.age * 0.35;
          const wave =
            Math.sin(fromFront * 1.3) *
            Math.exp(-Math.abs(fromFront) / 2.5) *
            (1 - drop.age / RIPPLE_FRAMES);
          x += (dx / distance) * wave * depth;
          y += (dy / distance) * wave * depth;
          glint = Math.max(glint, wave * 0.5);
        }
        return cover(x, y) * (0.5 + 0.35 * pulse) + glint * pulse;
      });
    };
  }
});

export const ALBUM_ART = [coverPulse, coverSpin, coverTiles, coverRipple];
