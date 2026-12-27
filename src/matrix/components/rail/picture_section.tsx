import { Section } from '@/components/rail/section';
import { Button } from '@/components/ui/button';
import LabeledSlider from '@/components/ui/labeled-slider';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { MatrixEditor } from '../../hooks/use_matrix_editor';
import { defaultDisplaySettings, type DisplaySettings } from '../../lib/display_settings';

interface DisplaySlider {
  key: Exclude<keyof DisplaySettings, 'inversion'>;
  label: string;
  min: number;
  max: number;
  step: number;
  format: (value: number) => string;
}

const SLIDERS: DisplaySlider[] = [
  { key: 'threshold', label: 'Threshold', min: 0, max: 255, step: 1, format: String },
  { key: 'brightness', label: 'Brightness', min: -100, max: 100, step: 1, format: String },
  { key: 'contrast', label: 'Contrast', min: 0.1, max: 3, step: 0.1, format: (v) => v.toFixed(1) },
  { key: 'gamma', label: 'Gamma', min: 0.1, max: 3, step: 0.01, format: (v) => v.toFixed(2) }
];

/** Corrects the finished picture. A video needs this to stand out; effects rarely do. */
export function PictureSection({ editor }: { editor: MatrixEditor }) {
  const { show, history, source } = editor;
  const settings = show.picture[source];
  const defaults = defaultDisplaySettings(source === 'video' ? 'video' : 'audio');
  const change = (changes: Partial<DisplaySettings>, name: string) =>
    history.commit(
      ({ picture }) => ({ picture: { ...picture, [source]: { ...picture[source], ...changes } } }),
      name,
      name
    );
  const isChanged = SLIDERS.some(({ key }) => settings[key] !== defaults[key]);

  return (
    <Section title="Final picture" meta={source === 'video' ? 'of the video' : 'of every effect'}>
      <div className="flex flex-col gap-4">
        {SLIDERS.map(({ key, label, ...range }) => (
          <LabeledSlider
            key={key}
            label={label}
            {...range}
            value={settings[key]}
            initial={defaults[key]}
            onChange={(value) => change({ [key]: value }, `Change ${label.toLowerCase()}`)}
          />
        ))}
        <div className="flex items-center justify-between">
          <Label htmlFor="invert" className="font-normal">
            Swap light and dark
          </Label>
          <Switch
            id="invert"
            checked={settings.inversion}
            onCheckedChange={(inversion) => change({ inversion }, 'Swap light and dark')}
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={!isChanged && !settings.inversion}
          onClick={() => change(defaults, 'Reset picture')}
        >
          Reset picture
        </Button>
      </div>
    </Section>
  );
}
