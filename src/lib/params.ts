/** Where a setting is shown. The look and transition settings are the same for all effects. */
export type ParamGroup = 'shape' | 'look' | 'music' | 'transition';

/** One effect setting. Switches are 0 or 1, and choices are an index into `options`. */
export interface EffectParam {
  label: string;
  group: ParamGroup;
  initial: number;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
  options?: readonly string[];
  isSwitch?: boolean;
  /** Setting that must be above 0, or have one certain value, for this one to have an effect. */
  needs?: string | [name: string, value: number];
}

export type EffectParams<Name extends string = string> = Record<Name, number>;

const asPercent = (value: number) => `${Math.round(value * 100)}%`;

interface RangeOptions {
  group?: ParamGroup;
  step?: number;
  format?: (value: number) => string;
}

export const range = (
  label: string,
  min: number,
  max: number,
  initial: number,
  { group = 'shape', step = 0.01, format = (value) => value.toFixed(2) }: RangeOptions = {}
): EffectParam => ({ label, group, initial, min, max, step, format });

export const percent = (
  label: string,
  initial: number,
  group: ParamGroup = 'shape',
  [min, max] = [0, 1]
) => range(label, min, max, initial, { group, format: asPercent });

export const count = (
  label: string,
  min: number,
  max: number,
  initial: number,
  group: ParamGroup = 'shape'
) => range(label, min, max, initial, { group, step: 1, format: String });

export const choice = (
  label: string,
  options: readonly string[],
  initial = 0,
  group: ParamGroup = 'shape'
): EffectParam => ({
  ...count(label, 0, options.length - 1, initial, group),
  format: (value) => options[value],
  options
});

export const toggle = (
  label: string,
  initial: boolean,
  group: ParamGroup = 'shape'
): EffectParam => ({
  ...count(label, 0, 1, Number(initial), group),
  format: (value) => (value ? 'On' : 'Off'),
  isSwitch: true
});

/** Whether a setting has any effect, given the others. */
export function isInUse({ needs }: EffectParam, values: EffectParams): boolean {
  if (needs === undefined) return true;
  return typeof needs === 'string' ? values[needs] > 0 : values[needs[0]] === needs[1];
}

export const initialValues = <Name extends string>(params: Record<Name, EffectParam>) =>
  Object.fromEntries(
    Object.entries<EffectParam>(params).map(([name, { initial }]) => [name, initial])
  ) as EffectParams<Name>;
