import { FOLLOW_OPTIONS } from '@/lib/audio_detection/hit_detector';
import { choice, type EffectParam, percent, range, toggle } from '@/lib/params';
import { TRANSITIONS } from '../sync/transition';

/** Effects take everything about their settings from here. */
export * from '@/lib/params';

const transition = (label: string) =>
  choice(
    label,
    TRANSITIONS.map(({ name }) => name),
    0,
    'transition'
  );

const transitionTime = (label: string, needs: string): EffectParam => ({
  ...range(label, 0.2, 3, 0.8, {
    group: 'transition',
    step: 0.1,
    format: (value) => `${value.toFixed(1)} s`
  }),
  needs
});

/** Settings that stay the same when another effect is picked. The high contrast is on purpose. */
export const COMMON_PARAMS = {
  brightness: percent('Brightness', 1, 'look', [0.1, 1]),
  contrast: percent('Contrast', 0.8, 'look'),
  glow: percent('Background glow', 0, 'look', [0, 0.3]),
  intro: transition('In'),
  introTime: transitionTime('In time', 'intro'),
  outro: transition('Out'),
  outroTime: transitionTime('Out time', 'outro')
};

/** How an effect was designed. */
export interface SharedDefaults {
  /** Index into `FOLLOW_OPTIONS`. */
  follow: number;
  fade: number;
  /** See `Effect.curve`. */
  curve?: number;
}

const syncParams = ({ follow, fade }: SharedDefaults) => ({
  react: toggle('React to music', true, 'music'),
  follow: choice(
    'Follow',
    FOLLOW_OPTIONS.map(({ label }) => label),
    follow,
    'music'
  ),
  sensitivity: percent('Sensitivity', 0.5, 'music'),
  fade: range('Fade', 50, 800, fade, {
    group: 'music',
    step: 10,
    format: (value) => `${value} ms`
  })
});

/** The settings that every effect has. */
export const sharedParams = (defaults: SharedDefaults) => ({
  ...syncParams(defaults),
  ...COMMON_PARAMS
});

export type SharedParam = keyof ReturnType<typeof sharedParams>;
