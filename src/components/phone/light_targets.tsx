import { type DeviceId, getZoneName } from '@/lib/devices';
import { showInfo } from '@/lib/notify';
import { session } from '@/lib/session';
import { useAppStore } from '@/store';
import { getZoneShapes, type PlacedLight } from './shapes';

/** Wide enough to hit with a finger. */
const kTargetWidth = 26;

function addAtPlayhead(from: number, to: number) {
  const { audioDuration, addBlock, fillZones } = useAppStore.getState();
  if (audioDuration === 0) showInfo('Add a song first', 'Then tap a light to add a block.', 1500);
  else if (from === to) addBlock(from, session.audioPosition);
  else fillZones(from, to, session.audioPosition);
}

/** Tapping a light adds a block to each of its rows. Its name is the one those rows have. */
export function LightTargets({ deviceId, lights }: { deviceId: DeviceId; lights: PlacedLight[] }) {
  const hasLabels = useAppStore((state) => state.settings.isZoneVisible);

  return lights.map(({ track, zones, label }, i) => {
    const from = lights.slice(0, i).reduce((sum, light) => sum + light.zones.length, 0);
    const to = from + zones.length - 1;
    const name = getZoneName(deviceId, from, to);
    return (
      <g key={i} className="group cursor-pointer" onClick={() => addAtPlayhead(from, to)}>
        <title>{`Tap to add blocks to light ${name}`}</title>
        <path
          d={track.d}
          stroke="transparent"
          strokeWidth={Math.max(kTargetWidth, track.width)}
          strokeLinecap={track.cap}
        />
        <path
          d={track.d}
          strokeWidth={track.width}
          strokeLinecap={track.cap}
          className="pointer-events-none stroke-signal opacity-0 transition-opacity group-hover:opacity-70"
        />
        {hasLabels && (
          <text
            {...label}
            textAnchor="middle"
            className="pointer-events-none fill-signal font-mono font-semibold"
            fontSize={15}
          >
            {name}
          </text>
        )}
      </g>
    );
  });
}

/** Points out the lights that belong to the row or button under the pointer. */
export function HoveredZones({ lights }: { lights: PlacedLight[] }) {
  const hovered = useAppStore((state) => state.hoveredZones);
  const isShown = useAppStore((state) => state.settings.showHoverGlyphPreview && !state.isPlaying);
  if (!isShown || !hovered) return null;
  const zones = getZoneShapes(lights).slice(hovered[0], hovered[1] + 1);
  return zones.map(({ d, width, cap, clip }) => (
    <path
      key={d}
      d={d}
      strokeWidth={width}
      strokeLinecap={cap}
      clipPath={clip}
      className="pointer-events-none stroke-signal"
    />
  ));
}
