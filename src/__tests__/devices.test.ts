import { expect, it } from 'vitest';
import { getLedGroups, getZoneName, isMatrixPhone, kDeviceIds, kDevices } from '@/lib/devices';

const timelineDevices = kDeviceIds.filter((id) => !isMatrixPhone(id));

// Source: "9_Technical Details.md" of SebiAi/custom-nothing-glyph-tools.
it('exports the tags each phone expects', () => {
  const tags = kDeviceIds.map((id) => {
    const { zoneCount, composer, custom2 } = kDevices[id];
    return [id, zoneCount, composer, custom2];
  });
  expect(tags).toEqual([
    ['NP1', 5, 'v1-Spacewar Glyph Composer', '5cols'],
    ['NP1_15', 15, 'v1-Spacewar Glyph Composer', '5cols'],
    ['NP2', 33, 'v1-Pong Glyph Composer', '33cols'],
    ['NP2a', 26, 'v1-Pacman Glyph Composer', '26cols'],
    ['NP2a_Plus', 26, 'v1-PacmanPro Glyph Composer', '26cols'],
    ['NP3a', 36, 'v1-Asteroids Glyph Composer', '36cols'],
    ['NP4a', 6, 'v1-Frogger Glyph Composer', '6cols'],
    ['NP4a_7', 7, 'v1-Frogger Glyph Composer', '7cols'],
    // Not in that page yet: the codename is from Google's device list, '4cols' follows the pattern.
    ['NP4b', 4, 'v1-SuperContra Glyph Composer', '4cols'],
    ['NP3', 625, 'v1-Metroid Glyph Composer', '625cols'],
    ['NP4a_Pro', 169, 'v1-FroggerPro Glyph Composer', '169cols']
  ]);
});

it.each(timelineDevices)('%s: light groups, buttons and fills cover every zone', (id) => {
  const { zoneCount, zoneButtons, fills } = kDevices[id];
  const all = Array.from({ length: zoneCount }, (_, zone) => zone);
  const covered = new Set(zoneButtons.flatMap(({ from, to }) => all.slice(from, to + 1)));
  expect(getLedGroups(id).flat()).toEqual(all);
  expect([...covered].sort((a, b) => a - b)).toEqual(all);
  expect(fills[0]).toMatchObject({ from: 0, to: zoneCount - 1 });
});

// Source: the "glyphId" tables and diagrams in "4_First Composition", with "9_Technical Details.md"
// for the direction of the columns.
it('names zones as the diagrams do', () => {
  expect(kDevices.NP1_15.zoneIds.slice(0, 9).join(' ')).toBe('1 2 3.3 3.4 3.1 3.2 5 4.8 4.7');
  expect(kDevices.NP2.zoneIds.slice(2, 5).join(' ')).toBe('3 4.1 4.2');
  expect(kDevices.NP2.zoneIds.slice(18).join(' ')).toBe(
    '4.16 5 6 7 8 9 11 10.8 10.7 10.6 10.5 10.4 10.3 10.2 10.1'
  );
  expect([0, 23, 24, 25].map((zone) => kDevices.NP2a.zoneIds[zone])).toEqual([
    '1.24',
    '1.1',
    '2',
    '3'
  ]);
  expect([0, 19, 20, 30, 31, 35].map((zone) => kDevices.NP3a.zoneIds[zone])).toEqual([
    '1.1',
    '1.20',
    '2.1',
    '2.11',
    '3.1',
    '3.5'
  ]);
});

it('names ranges from low to high, and whole lights by their number', () => {
  expect(getZoneName('NP2', 25, 27)).toBe('10.6–10.8');
  expect(getZoneName('NP2', 25, 32)).toBe('10');
  expect(kDevices.NP1_15.zoneButtons.map(({ label }) => label).join(' ')).toBe(
    '1 2 3 4 5 3.1 3.2 3.3 3.4 4.1–4.3 4.4–4.6 4.7–4.8'
  );
});
