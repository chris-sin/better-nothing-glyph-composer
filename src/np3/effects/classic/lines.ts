import { clamp, sampleAt, TAU } from '../../draw/math';
import { CENTER, MATRIX_SIZE } from '../../lib/matrix';
import { BEAT, ENERGY } from '@/lib/audio_detection/hit_detector';
import { defineEffect } from '../effect';
import { percent, range } from '../params';

const LAST = MATRIX_SIZE - 1;
const columns = Array.from({ length: MATRIX_SIZE }, (_, column) => column);

export const beatMonitor = defineEffect({
  id: 'beatmonitor',
  name: 'Beat monitor',
  description: 'A heart-monitor line: waves grow with the music, a spike runs across on every beat',
  shared: { follow: ENERGY, fade: 180 },
  params: {
    waveHeight: range('Wave height', 0, 2, 1),
    waveSpeed: range('Wave speed', 0, 2, 1),
    lineThickness: range('Line thickness', 0, 1, 0.35),
    baselineBrightness: percent('Resting line', 0.35),
    spike: percent('Beat spike', 0.8, 'music')
  },
  start: (p) => {
    const halo = Math.round(p.lineThickness * 2.4);
    const rest = p.baselineBrightness;
    let phase = 0;
    let spikes: number[] = [];
    return ({ hit, energy, drive, pulse }, field) => {
      phase += 0.06 * p.waveSpeed * (0.4 + energy);
      if (hit && p.spike > 0) spikes = [...spikes, -2].slice(-4);
      spikes = spikes.map((position) => position + 0.9).filter((x) => x <= MATRIX_SIZE + 3);

      const rows = columns.map((column) => {
        const x = column / LAST;
        const wave =
          Math.sin((x + phase) * TAU) * 0.6 +
          Math.sin((x + phase) * Math.PI * 5) * 0.25 +
          Math.sin((x * 3 - phase) * Math.PI * 3) * 0.15;
        const spike = spikes.reduce((sum, position) => {
          const dx = column - position;
          return sum + 7 * Math.exp(-(dx ** 2) / 1.2) - 3 * Math.exp(-((dx - 1.6) ** 2) / 0.8);
        }, 0);
        const y = wave * 5 * p.waveHeight * drive - p.spike * spike;
        return clamp(Math.round(CENTER + y), 0, LAST);
      });

      const isResting = drive < 0.02 && spikes.length === 0;
      const level = isResting ? rest : rest + (1 - rest) * Math.max(drive, pulse * 0.6);
      rows.forEach((row, column) => {
        const previous = rows[column - 1] ?? row;
        for (let y = Math.min(previous, row); y <= Math.max(previous, row); y++) {
          field.set(column, y, level);
        }
        for (let offset = 1; offset <= halo; offset++) {
          field.put(column, row + offset, level * 0.6);
          field.put(column, row - offset, level * 0.6);
        }
      });
    };
  }
});

export const spectrum = defineEffect({
  id: 'spectrum',
  name: 'Spectrum',
  description: 'Frequency bars, bass to treble, with falling peaks that flash on beats',
  shared: { follow: BEAT, fade: 140 },
  params: {
    barSensitivity: range('Bar height', 0.5, 2, 1),
    frequencyRange: range('Range', 0.3, 1, 1),
    peakHold: percent('Peak hold', 0.3),
    flash: percent('Beat flash', 0.6, 'music')
  },
  start: (p) => {
    const holdFrames = Math.trunc(p.peakHold * 45);
    const peaks = columns.map(() => ({ height: 0, age: 0 }));
    return ({ bands, pulse }, field) => {
      const accent = 1 - 0.55 * p.flash * (1 - pulse);
      peaks.forEach((peak, column) => {
        const band = sampleAt(bands, (column / LAST) * p.frequencyRange);
        const height = Math.min(band * p.barSensitivity, 1) * MATRIX_SIZE;
        if (height >= peak.height) Object.assign(peak, { height, age: 0 });
        else if (++peak.age > holdFrames) peak.height = Math.max(height, peak.height - 0.35);

        const full = Math.floor(height);
        for (let k = 0; k < full; k++) {
          field.put(column, LAST - k, (0.45 + 0.55 * (1 - k / full)) * accent);
        }
        field.put(column, LAST - full, (height - full) * 0.9 * accent);
        const peakRow = Math.round(peak.height);
        if (holdFrames > 0 && peakRow > full + 1) {
          field.put(column, MATRIX_SIZE - peakRow, 0.6 + 0.4 * pulse);
        }
      });
    };
  }
});

export const peakColumns = defineEffect({
  id: 'notemap',
  name: 'Peak columns',
  description: 'Columns rise where bands are strong and fall slowly',
  shared: { follow: ENERGY, fade: 180 },
  params: {
    noteRange: range('Height', 0.3, 1, 1),
    threshold: percent('Threshold', 0.3, 'shape', [0, 0.8]),
    noteHold: percent('Hold', 0.4)
  },
  start: (p) => {
    const heights = columns.map(() => 0);
    const kept = 1 - (1 - p.noteHold) * 0.25;
    return ({ bands, drive }, field) =>
      heights.forEach((height, column) => {
        const band = bands[Math.floor((column * bands.length) / MATRIX_SIZE)];
        const over = Math.max(0, (band - p.threshold) / (1 - p.threshold));
        heights[column] = Math.max(over * MATRIX_SIZE * p.noteRange, height * kept);
        for (let k = 0; k < Math.floor(heights[column]); k++) {
          field.put(column, LAST - k, 0.5 + 0.5 * drive);
        }
      });
  }
});
