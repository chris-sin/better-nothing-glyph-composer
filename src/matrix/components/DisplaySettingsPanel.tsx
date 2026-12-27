import { Palette, RotateCcw, Settings, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { DisplaySettings } from '../lib/display_settings';
import { DISPLAY_SLIDERS } from './display_sliders';
import LabeledSlider from '@/components/ui/labeled-slider';

interface DisplaySettingsPanelProps {
  open: boolean;
  settings: DisplaySettings;
  onChange: (settings: DisplaySettings) => void;
  defaults: DisplaySettings;
  onClose: () => void;
}

export default function DisplaySettingsPanel({
  open,
  settings,
  onChange,
  defaults,
  onClose
}: DisplaySettingsPanelProps) {
  return (
    <>
      {open && <div className="fixed inset-0 bg-black/30 z-55" onClick={onClose} />}
      <div
        inert={!open}
        className={`fixed top-0 left-0 h-full w-80 bg-black/95 border-r border-white/20 z-60 transform transition-transform duration-300 ease-in-out ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex flex-col h-full">
          <div className="flex items-center justify-between p-4 border-b border-white/10">
            <div className="flex items-center space-x-2">
              <Settings className="h-5 w-5 text-white" />
              <h2 className="text-lg font-semibold text-white font-[ndot] tracking-wider uppercase">
                Dot Matrix Settings
              </h2>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              aria-label="Close dot matrix settings"
              className="text-white hover:text-white hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 pb-24 space-y-4">
            <h4 className="text-sm font-medium text-white flex items-center space-x-2 font-[ndot] tracking-wide">
              <Palette className="h-4 w-4" />
              <span>Video Processing</span>
            </h4>
            {DISPLAY_SLIDERS.map(({ key, label, icon, ...slider }) => (
              <LabeledSlider
                key={key}
                {...slider}
                label={label}
                icon={icon}
                value={settings[key]}
                initial={defaults[key]}
                onChange={(value) => onChange({ ...settings, [key]: value })}
                className="p-3 bg-white/5 rounded-lg"
              />
            ))}
            <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
              <Label htmlFor="inversion" className="text-sm text-white">
                Invert Colors
              </Label>
              <Switch
                id="inversion"
                checked={settings.inversion}
                onCheckedChange={(inversion) => onChange({ ...settings, inversion })}
                aria-label="Invert colors"
              />
            </div>
          </div>

          <div className="p-4 border-t border-white/10">
            <Button
              variant="outline"
              onClick={() => onChange(defaults)}
              className="w-full flex items-center justify-center space-x-2 border-white/20 text-white hover:bg-white/10 hover:border-white/40"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Reset to Defaults</span>
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
