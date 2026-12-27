import { Contrast, Zap } from 'lucide-react';
import type { ReactNode } from 'react';
import type { DisplaySettings } from '../lib/display_settings';

interface DisplaySlider {
  key: Exclude<keyof DisplaySettings, 'inversion'>;
  label: string;
  icon?: ReactNode;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
}

export const DISPLAY_SLIDERS: DisplaySlider[] = [
  { key: 'brightness', label: 'Brightness', min: -100, max: 100, step: 1, format: String },
  {
    key: 'contrast',
    label: 'Contrast',
    icon: <Contrast className="h-3 w-3" />,
    min: 0.1,
    max: 3,
    step: 0.1,
    format: (value) => value.toFixed(1)
  },
  {
    key: 'threshold',
    label: 'Threshold',
    icon: <Zap className="h-3 w-3" />,
    min: 0,
    max: 255,
    step: 1,
    format: String
  },
  {
    key: 'gamma',
    label: 'Gamma',
    min: 0.1,
    max: 3,
    step: 0.01,
    format: (value) => value.toFixed(2)
  }
];
