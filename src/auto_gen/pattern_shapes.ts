type Step = {
  group: number;
  brightness: number;
  /** Relight LEDs that are still held from an earlier frame. */
  force?: boolean;
};

/** Decides which of the chosen groups light up, in order, and how brightly. */
type PatternShape = (groups: number[], brightness: number, intensity: number) => Step[];

/** Lights groups one after another, fading towards the end and wrapping if there are too few. */
const sweep = (groups: number[], brightness: number, length: number): Step[] =>
  Array.from({ length }, (_, i) => ({
    group: groups[i % groups.length],
    brightness: Math.floor(brightness * (1 - i / length))
  }));

const wave: PatternShape = (groups, brightness, intensity) => {
  const width = Math.max(1, Math.floor(groups.length / 2));
  return sweep(groups, brightness, Math.floor(width * (1 + intensity * 0.5)));
};

const chase: PatternShape = (groups, brightness, intensity) =>
  sweep(groups, brightness, Math.max(2, Math.floor(groups.length * (1 + intensity * 0.5))));

const spiral: PatternShape = (groups, brightness, intensity) => {
  const center = Math.floor(groups.length / 2);
  const radius = center + Math.floor(intensity);
  return groups.map((group, i) => ({
    group,
    brightness: Math.floor(brightness * (1 - Math.abs(i - center) / Math.max(radius, 1)))
  }));
};

const bounce: PatternShape = (groups, brightness, intensity) => [
  {
    group: groups[Math.floor(groups.length / 2)],
    brightness: Math.floor(brightness * (1 + intensity * 0.3))
  }
];

const pulse: PatternShape = (groups, brightness, intensity) =>
  groups.map((group) => ({
    group,
    brightness: Math.floor(brightness * Math.abs(Math.sin(intensity * Math.PI))),
    force: true
  }));

const ripple: PatternShape = (groups, brightness, intensity) => {
  const center = Math.floor(groups.length / 2);
  if (center === 0) return [];
  const rippleCount = Math.max(1, Math.floor(intensity));
  return Array.from({ length: rippleCount }, (_, i) => {
    const radius = (Math.floor(center * intensity) + i * 2) % center;
    const rippleBrightness = Math.floor(brightness * (1 - radius / center) * (1 - i * 0.3));
    return groups
      .filter((_group, position) => Math.abs(position - center) === radius)
      .map((group) => ({ group, brightness: rippleBrightness }));
  }).flat();
};

export const PATTERN_SHAPES = { wave, spiral, bounce, pulse, chase, ripple };
export type PatternType = keyof typeof PATTERN_SHAPES;
