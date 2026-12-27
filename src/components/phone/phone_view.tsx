import { useRef } from 'react';
import { useFrame } from '@/hooks/use_frame';
import type { DeviceId } from '@/lib/devices';
import { session } from '@/lib/session';
import { getZoneLevels } from '@/lib/zone_levels';
import { useAppStore } from '@/store';
import { kDrawings } from './drawings';
import { Body } from './hardware';
import { HoveredZones, LightTargets } from './light_targets';
import { getOutlines, getZoneShapes, type Shape } from './shapes';

/** Dim light looks brighter to the eye than its number suggests, the glow around it even more. */
const kGlowCurve = 0.72;
const kCoreCurve = 0.85;

type LinesProps = { shapes: (Shape & { clip?: string })[]; extraWidth: number };

function Lines({ shapes, extraWidth, ...props }: LinesProps) {
  return shapes.map(({ d, width, cap, color, clip }, i) => (
    <path
      key={i}
      {...props}
      stroke={color}
      d={d}
      strokeWidth={width + extraWidth}
      strokeLinecap={cap}
      clipPath={clip}
    />
  ));
}

/** The back of the phone. Its lights show the blocks at the playback position. */
export function PhoneView({ deviceId }: { deviceId: Exclude<DeviceId, 'NP3'> }) {
  const { lights, buttons, Hardware } = kDrawings[deviceId];
  const zones = getZoneShapes(lights);
  const glowRef = useRef<SVGGElement>(null);
  const coreRef = useRef<SVGGElement>(null);
  const bloomRef = useRef<HTMLDivElement>(null);
  const shown = useRef<number[]>([]);

  useFrame(() => {
    const levels = getZoneLevels(useAppStore.getState().items, session.audioPosition);
    let total = 0;
    levels.forEach((level, zone) => {
      total += level;
      const glow = glowRef.current?.children[zone] as SVGElement | undefined;
      const core = coreRef.current?.children[zone] as SVGElement | undefined;
      if (!glow || !core || shown.current[zone] === level) return;
      glow.style.opacity = String(level ** kGlowCurve);
      core.style.opacity = String(level ** kCoreCurve);
      shown.current[zone] = level;
    });
    if (bloomRef.current) bloomRef.current.style.opacity = String(total / levels.length);
  });

  return (
    <div className="relative flex h-full items-center justify-center">
      <div
        ref={bloomRef}
        className="pointer-events-none absolute aspect-3/5 h-full rounded-full bg-radial from-white/20 via-white/5 via-45% to-transparent to-70% opacity-0 blur-2xl"
      />
      <svg
        data-tour="lights"
        viewBox="5 10 330 680"
        className="relative h-full max-h-150 w-auto select-none drop-shadow-2xl"
        role="img"
        aria-label="Back of the phone with its lights"
        fill="none"
      >
        <defs>
          <filter id="phone-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="5.5" result="near" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="12" result="far" />
            <feMerge>
              <feMergeNode in="far" />
              <feMergeNode in="near" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          {getOutlines(lights).map(({ id, d }) => (
            <clipPath key={id} id={id}>
              <path d={d} />
            </clipPath>
          ))}
          <linearGradient id="phone-lens" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#222430" />
            <stop offset="50%" stopColor="#0a0b0e" />
            <stop offset="100%" stopColor="#191b24" />
          </linearGradient>
        </defs>
        <Body buttons={buttons} />
        <Hardware />
        <g stroke="#31343e">
          <Lines shapes={lights.map((light) => light.track)} extraWidth={0} />
        </g>
        <g ref={glowRef} stroke="#fff" filter="url(#phone-glow)" className="*:opacity-0">
          <Lines shapes={zones} extraWidth={2.5} />
        </g>
        <g ref={coreRef} stroke="#fff" className="*:opacity-0">
          <Lines shapes={zones} extraWidth={-2} />
        </g>
        <HoveredZones lights={lights} />
        <LightTargets deviceId={deviceId} lights={lights} />
      </svg>
    </div>
  );
}
