import { clamp, fadePerFrame, hash01, TAU } from '../../draw/math';
import { CENTER, MATRIX_SIZE, type Pixel, PIXELS } from '../../lib/matrix';
import { binOf, FINE_BINS, highest } from '@/lib/audio_detection/fine_spectrum';
import { BEAT } from '@/lib/audio_detection/hit_detector';
import { defineEffect, type Effect } from '../effect';
import { type EffectParam, type EffectParams, percent, range } from '../params';

/**
 * What one pixel listens to: the loudest sound between two frequencies. It is off while that sound
 * is at most `from` (0-1), fully on from `to`, and dimmed in between. Pixels in a line with rising
 * limits make a bar that grows.
 */
export interface Zone {
  lowHz: number;
  highHz: number;
  from: number;
  to: number;
}

/** Pixel position relative to the round edge: 0 is the centre, 1 the rim. */
export interface ZonePixel extends Omit<Pixel, 'distance' | 'visible'> {
  distance: number;
}

/** Returns the zone of a pixel, or null to keep it dark. */
export type ZoneLayout = (pixel: ZonePixel) => Zone | null;

export const EDGE = CENTER + 0.5;
const SPIN_SECONDS = 10;

const pitchToHz = (position: number, lowest: number, highest: number) =>
  lowest * (highest / lowest) ** clamp(position);

/** Zone for band `index` of `total`, in equal musical steps between two frequencies. */
export const bandZone = (
  index: number,
  total: number,
  { from, to }: { from: number; to: number },
  [lowest, highest] = [35, 12_000]
): Zone => ({
  lowHz: pitchToHz(index / total, lowest, highest),
  highHz: pitchToHz((index + 1) / total, lowest, highest),
  from,
  to
});

/** Limits for a pixel that lights once the sound reaches `position` (0-1). */
export const growing = (position: number, softness = 0.12) => {
  const from = clamp(position) * (1 - softness);
  return { from, to: from + softness };
};

export const zoneHash = (a: number, b: number) => hash01(a, b, 0x3c6ef372);

/** Zone for a pixel with its own random frequency and limit. */
export const randomZone = (pitch: number, width: number, limit: number): Zone => {
  const lowHz = pitchToHz(pitch, 35, 14_000);
  return { lowHz, highHz: lowHz * width, from: limit, to: limit + 0.25 };
};

interface ZoneEffectDefinition<Name extends string> extends Pick<
  Effect,
  'id' | 'name' | 'description'
> {
  fade: number;
  params: Record<Name, EffectParam>;
  layout: (params: EffectParams<Name>) => ZoneLayout;
}

/** An effect that is fully described by what each pixel listens to. */
export const defineZoneEffect = <Name extends string>({
  fade,
  params,
  layout,
  ...effect
}: ZoneEffectDefinition<Name>): Effect =>
  defineEffect({
    ...effect,
    shared: { follow: BEAT, fade, curve: 2.2 },
    params: {
      ...(params as Record<string, EffectParam>),
      spin: range('Spin', -1, 1, 0),
      tilt: range('Bass ↔ treble', -1, 1, 0, { group: 'music' }),
      punch: percent('Beat punch', 0.35, 'music')
    },
    start: (all) => {
      const zoneOf = layout(all as EffectParams<Name>);
      const { listeners, pixels } = connect(zoneOf, all.tilt);
      const heard = new Float32Array(listeners.length);
      const picture = new Float32Array(PIXELS.length);
      const fadeKept = fadePerFrame(all.fade);
      const turnPerFrame = (all.spin * TAU) / (SPIN_SECONDS * 60);

      return ({ spectrum, pulse, frame }, field) => {
        listeners.forEach(({ first, last, gain }, i) => {
          const level = Math.min(1, highest(spectrum, first, last) * gain);
          heard[i] = Math.max(level, level + (heard[i] - level) * fadeKept);
        });
        const punch = 1 + all.punch * pulse * 0.6;
        pixels.forEach(({ index, listener, from, to }) => {
          picture[index] = clamp((heard[listener] - from) / (to - from)) * punch;
        });
        if (!turnPerFrame) return field.levels.set(picture);

        const [cos, sin] = [Math.cos(frame * turnPerFrame), Math.sin(frame * turnPerFrame)];
        field.paint(({ col, row }) => {
          const [dx, dy] = [col - CENTER, row - CENTER];
          const x = Math.round(CENTER + dx * cos + dy * sin);
          const y = Math.round(CENTER - dx * sin + dy * cos);
          const isInside = Math.min(x, y) >= 0 && Math.max(x, y) < MATRIX_SIZE;
          return isInside ? picture[y * MATRIX_SIZE + x] : 0;
        });
      };
    }
  });

/** Lists the different frequency ranges once, and which pixels listen to each. */
function connect(zoneOf: ZoneLayout, tilt: number) {
  const listeners: { first: number; last: number; gain: number }[] = [];
  const listenerOfRange = new Map<string, number>();
  const pixels = PIXELS.flatMap((pixel, index) => {
    const distance = pixel.distance / EDGE;
    const zone = distance > 1.02 ? null : zoneOf({ ...pixel, distance });
    if (!zone) return [];
    const [first, last] = [binOf(zone.lowHz), binOf(zone.highHz)];
    const key = `${first}-${last}`;
    if (!listenerOfRange.has(key)) {
      listenerOfRange.set(key, listeners.length);
      // Up to 12 dB louder at one end of the spectrum and softer at the other.
      const pitch = (first + last) / 2 / FINE_BINS;
      listeners.push({ first, last, gain: 10 ** (tilt * (pitch - 0.55) * 1.2) });
    }
    return [{ index, listener: listenerOfRange.get(key)!, from: zone.from, to: zone.to }];
  });
  return { listeners, pixels };
}
