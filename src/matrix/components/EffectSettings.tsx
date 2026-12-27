import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';
import { EFFECTS } from '../effects';
import { defaultParams, type Effect } from '../effects/effect';
import { type EffectParams, isInUse, type ParamGroup } from '../effects/params';
import ControlButton from './ControlButton';
import EffectContentCard from './EffectContentCard';
import ParamControl from '@/components/ui/param-control';
import SettingsCard from './SettingsCard';

const SHARED_NOTE = 'Shared by all effects, so it stays when you pick another one.';
const CARDS: { group: ParamGroup; title: string; note?: string }[] = [
  { group: 'shape', title: 'This effect' },
  { group: 'look', title: 'Look', note: SHARED_NOTE },
  { group: 'music', title: 'Music sync' },
  { group: 'transition', title: 'In and out', note: SHARED_NOTE }
];

interface EffectSettingsProps {
  effect: Effect | null;
  params: EffectParams | null;
  text: string;
  /** Shown with the In and out settings. */
  transitionPreview: ReactNode;
  onSelect: (effectId: string) => void;
  onChange: (params: EffectParams) => void;
  onChangeText: (text: string) => void;
  onChooseCover: (picture: File) => void;
}

/** The settings of the picked effect: its own and the ones that every effect has. */
export default function EffectSettings({
  effect,
  params,
  text,
  transitionPreview,
  onSelect,
  onChange,
  onChangeText,
  onChooseCover
}: EffectSettingsProps) {
  const index = EFFECTS.findIndex(({ id }) => id === effect?.id);
  const flip = (by: number) => onSelect(EFFECTS.at((index + by) % EFFECTS.length)!.id);
  const all = Object.entries(effect?.params ?? {});
  const isChanged = all.some(([name, { initial }]) => params?.[name] !== initial);

  return (
    <section
      aria-label="Effect settings"
      className="flex min-h-0 flex-col gap-4 rounded-3xl bg-panel p-5"
    >
      <div className="flex items-center gap-2">
        <ControlButton label="Previous effect" onClick={() => flip(index < 0 ? 0 : -1)}>
          <ChevronLeft className="size-4" />
        </ControlButton>
        <div className="min-w-0 flex-1 text-center">
          <h3 className="truncate font-[ndot] text-xl tracking-wide">
            {effect?.name ?? 'No effect'}
          </h3>
          <p className="font-mono text-xs text-label">
            {index + 1} / {EFFECTS.length}
          </p>
        </div>
        <ControlButton label="Next effect" onClick={() => flip(1)}>
          <ChevronRight className="size-4" />
        </ControlButton>
      </div>
      <p className="text-center text-xs text-label">
        {effect?.description ?? 'Pick a light effect to draw it for your song.'}
      </p>
      {effect && params && (
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pr-2">
          {effect.shows && (
            <EffectContentCard shows={effect.shows} {...{ text, onChangeText, onChooseCover }} />
          )}
          {CARDS.map(({ group, title, note }) => {
            const shown = all.filter(
              ([, param]) => param.group === group && isInUse(param, params)
            );
            if (shown.length === 0) return null;
            return (
              <SettingsCard key={group} title={title} note={note}>
                {shown.map(([name, param]) => (
                  <ParamControl
                    key={name}
                    param={param}
                    value={params[name]}
                    onChange={(value) => onChange({ ...params, [name]: value })}
                  />
                ))}
                {group === 'transition' && transitionPreview}
              </SettingsCard>
            );
          })}
          <ControlButton
            label="Reset all"
            disabled={!isChanged}
            onClick={() => onChange(defaultParams(effect))}
          >
            <RotateCcw className="mr-2 size-4" />
            Reset all
          </ControlButton>
        </div>
      )}
    </section>
  );
}
