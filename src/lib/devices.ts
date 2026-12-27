import { kMajorVersion } from './consts';

/** A button that adds one block to every zone from `from` to `to`, inclusive. */
export type ZoneButton = { label: string; from: number; to: number };

export type Device = {
  name: string;
  zoneCount: number;
  /**
   * Tags the phone checks on import. Read this before changing them:
   * https://github.com/SebiAi/custom-nothing-glyph-tools/blob/main/docs/9_Technical%20Details.md
   */
  composer: string;
  custom2: string;
  /** What people should know before they rely on this phone. */
  note?: string;
  /** Name of every zone in CSV order, such as 4.1, as in SebiAi's diagrams. */
  zoneIds: string[];
  /** One for each light, then for parts of the long ones. */
  zoneButtons: ZoneButton[];
  /** Buttons for whole areas of the phone. The first one always fills every zone. */
  fills: (ZoneButton & { title: string })[];
};

const codename = (name: string) => `v1-${name} Glyph Composer`;

const lightOf = (zoneId: string) => zoneId.split('.')[0];

/** Zones `first` to `last` of a light. The numbers can run against the CSV columns. */
const parts = (light: number, first: number, last: number) =>
  Array.from(
    { length: Math.abs(last - first) + 1 },
    (_, i) => `${light}.${first + (last > first ? i : -i)}`
  );

/** The columns of each light, in CSV order. */
function groupByLight(zoneIds: string[]): number[][] {
  const groups = new Map<string, number[]>();
  zoneIds.forEach((id, zone) =>
    groups.set(lightOf(id), [...(groups.get(lightOf(id)) ?? []), zone])
  );
  return [...groups.values()];
}

/** Names a range of zones of one light: "4" for all of it, else "4.1" or "4.1–4.5". */
function nameZones(zoneIds: string[], from: number, to: number): string {
  const light = lightOf(zoneIds[from]);
  if (to - from + 1 === zoneIds.filter((id) => lightOf(id) === light).length) return light;
  const ends = [zoneIds[from], zoneIds[to]];
  if (from === to) return ends[0];
  const isReversed = Number(ends[0].split('.')[1]) > Number(ends[1].split('.')[1]);
  return (isReversed ? ends.reverse() : ends).join('–');
}

type Options = Pick<Device, 'name' | 'composer' | 'custom2' | 'note' | 'zoneIds'> & {
  /** Parts of lights that get a button of their own, as first and last column. */
  partButtons?: [from: number, to: number][];
};

function defineDevice({ partButtons = [], ...device }: Options): Device {
  const { zoneIds } = device;
  const button = (from: number, to: number) => ({ label: nameZones(zoneIds, from, to), from, to });
  const lights = groupByLight(zoneIds).map((zones) => button(zones[0], zones.at(-1)!));
  return {
    ...device,
    zoneCount: zoneIds.length,
    zoneButtons: [
      ...lights.sort((a, b) => Number(a.label) - Number(b.label)),
      ...partButtons.map(([from, to]) => button(from, to))
    ],
    fills: [
      { label: 'All lights', title: 'Add blocks to all lights', from: 0, to: zoneIds.length - 1 }
    ]
  };
}

/** A square matrix with its own editor, so its pixels have no names. */
const defineMatrix = (name: string, code: string, size: number): Device => ({
  name,
  zoneCount: size ** 2,
  composer: codename(code),
  custom2: `${size ** 2}cols`,
  zoneIds: [],
  zoneButtons: [],
  fills: []
});

/** Phone (2a) and (2a) Plus have the same lights, but each only accepts its own codename. */
const kPhone2a = {
  custom2: '26cols',
  zoneIds: [...parts(1, 24, 1), '2', '3'],
  partButtons: [
    [16, 23],
    [8, 15],
    [0, 7]
  ]
} satisfies Partial<Options>;

export const kDevices = {
  NP1: defineDevice({
    name: 'Phone (1)',
    composer: codename('Spacewar'),
    custom2: '5cols',
    zoneIds: ['1', '2', '3', '4', '5']
  }),
  NP1_15: defineDevice({
    name: 'Phone (1) | 15 Zone',
    composer: codename('Spacewar'),
    custom2: '5cols', // The phone rejects 15cols.
    zoneIds: ['1', '2', '3.3', '3.4', '3.1', '3.2', '5', ...parts(4, 8, 1)],
    partButtons: [
      [4, 4],
      [5, 5],
      [2, 2],
      [3, 3],
      [12, 14],
      [9, 11],
      [7, 8]
    ]
  }),
  NP2: defineDevice({
    name: 'Phone (2)',
    composer: codename('Pong'),
    custom2: '33cols',
    zoneIds: [
      ...['1', '2', '3'],
      ...parts(4, 1, 16),
      ...['5', '6', '7', '8', '9', '11'],
      ...parts(10, 8, 1)
    ],
    partButtons: [
      [3, 7],
      [8, 14],
      [15, 18],
      [31, 32],
      [28, 30],
      [25, 27]
    ]
  }),
  NP2a: defineDevice({
    ...kPhone2a,
    name: 'Phone (2a)',
    composer: codename('Pacman')
  }),
  NP2a_Plus: defineDevice({
    ...kPhone2a,
    name: 'Phone (2a) Plus',
    composer: codename('PacmanPro')
  }),
  NP3a: defineDevice({
    name: 'Phone (3a) / (3a) Pro',
    composer: codename('Asteroids'),
    custom2: '36cols',
    zoneIds: [...parts(1, 1, 20), ...parts(2, 1, 11), ...parts(3, 1, 5)],
    partButtons: [
      [0, 6],
      [7, 13],
      [14, 19],
      [20, 22],
      [23, 27],
      [28, 30],
      [31, 32],
      [33, 35]
    ]
  }),
  NP4a: defineDevice({
    name: 'Phone (4a)',
    composer: codename('Frogger'),
    custom2: '6cols',
    zoneIds: ['1', '2', '3', '4', '5', '6']
  }),
  NP4a_7: defineDevice({
    name: 'Phone (4a) + red light',
    composer: codename('Frogger'),
    custom2: '7cols',
    note: 'Nothing doesn’t officially support the red light. An update may stop it from working.',
    zoneIds: ['1', '2', '3', '4', '5', '6', '7']
  }),
  NP4b: defineDevice({
    name: 'Phone (4b)',
    // From Nothing's SDK and Google's device list. No source confirms '4cols': all other phones
    // have their number of columns there.
    composer: codename('SuperContra'),
    custom2: '4cols',
    note: 'New, and not tried on a real Phone (4b) yet. Tell us if the import works.',
    zoneIds: ['1', '2', '3', '4']
  }),
  NP3: defineMatrix('Phone (3)', 'Metroid', 25),
  NP4a_Pro: {
    ...defineMatrix('Phone (4a) Pro', 'FroggerPro', 13),
    note: 'New, and not tried on a real Phone (4a) Pro yet. Tell us if the import works.'
  }
} satisfies Record<string, Device>;

export type DeviceId = keyof typeof kDevices;

/** Phones with a matrix instead of lights, which have an editor of their own. */
export type MatrixDeviceId = 'NP3' | 'NP4a_Pro';
export type TimelineDeviceId = Exclude<DeviceId, MatrixDeviceId>;

export const isMatrixPhone = (id: DeviceId): id is MatrixDeviceId =>
  id === 'NP3' || id === 'NP4a_Pro';

export const kDeviceIds = Object.keys(kDevices) as DeviceId[];
export const kAlbum = `BNGC v${kMajorVersion}`;

export const getDevice = (id: DeviceId): Device => kDevices[id];

export const findDeviceByZoneCount = (zoneCount: number): Device | undefined =>
  Object.values(kDevices).find((device) => device.zoneCount === zoneCount);

/** The physical lights of a phone, each as the list of zones it is made of. */
export const getLedGroups = (id: DeviceId): number[][] => groupByLight(getDevice(id).zoneIds);

/** Whether blocks made for one phone also fit another. */
export const hasSameZones = (a: DeviceId, b: DeviceId) =>
  getDevice(a).zoneIds.join() === getDevice(b).zoneIds.join();

export const getZoneName = (id: DeviceId, from: number, to = from): string =>
  nameZones(getDevice(id).zoneIds, from, to);
