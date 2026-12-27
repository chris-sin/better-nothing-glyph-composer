import { Loader2, RotateCcw } from 'lucide-react';
import { type AutoStyleId, kAutoStyles } from '@/auto_gen';
import { Button } from '@/components/ui/button';
import Chip from '@/components/ui/chip';
import ParamControl from '@/components/ui/param-control';
import { isInUse, type ParamGroup } from '@/lib/params';
import { useAppStore } from '@/store';
import { getAutoGroups, getAutoValues } from '@/store/auto';
import { Section } from '../section';
import { AutoTarget } from './auto_target';
import { useAutoRun } from './use_auto_run';

const kGroups: { group: ParamGroup; title: string }[] = [
  { group: 'music', title: 'What it listens to' },
  { group: 'shape', title: 'How the lights take turns' },
  { group: 'look', title: 'How they shine' }
];

function StyleSection() {
  const { style } = useAppStore((state) => state.auto);
  const { updateAuto } = useAppStore.getState();
  return (
    <Section title="Style">
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(kAutoStyles) as AutoStyleId[]).map((id) => (
          <Chip
            key={id}
            className="px-2.5"
            aria-pressed={id === style}
            onClick={() => updateAuto({ style: id })}
          >
            {kAutoStyles[id].name}
          </Chip>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">{kAutoStyles[style].hint}</p>
    </Section>
  );
}

/** The settings of the chosen style. Every style remembers its own. */
function StyleSettings() {
  const auto = useAppStore((state) => state.auto);
  const { updateAuto } = useAppStore.getState();
  const values = getAutoValues(auto);
  const params = Object.entries(kAutoStyles[auto.style].params);
  const { [auto.style]: own, ...others } = auto.changed;

  return (
    <>
      <div data-tour="auto-tuning" className="border-b">
        {kGroups.map(({ group, title }) => (
          <Section key={group} title={title}>
            <div className="flex flex-col gap-4">
              {params
                .filter(([, param]) => param.group === group && isInUse(param, values))
                .map(([name, param]) => (
                  <ParamControl
                    key={name}
                    param={param}
                    value={values[name]}
                    onChange={(value) =>
                      updateAuto({
                        changed: { ...others, [auto.style]: { ...values, [name]: value } }
                      })
                    }
                  />
                ))}
            </div>
          </Section>
        ))}
      </div>
      <div className="flex justify-center py-3">
        <Button
          variant="ghost"
          size="sm"
          disabled={!own}
          onClick={() => updateAuto({ changed: others })}
        >
          <RotateCcw /> Reset {kAutoStyles[auto.style].name}
        </Button>
      </div>
    </>
  );
}

/** Makes blocks from the music. Repeated for other lights or parts, it builds up a show. */
export function AutoTab() {
  const hasAudio = useAppStore((state) => state.audioDuration > 0);
  const hasLights = useAppStore((state) => getAutoGroups(state).length > 0);
  const { run, isRunning } = useAutoRun();
  return (
    <>
      <div data-tour="auto-style" className="border-b">
        <StyleSection />
        <AutoTarget />
      </div>
      <StyleSettings />
      <div className="sticky bottom-0 z-10 flex flex-col gap-2 border-t bg-rail px-4.5 py-3">
        <Button disabled={!hasAudio || !hasLights || isRunning} onClick={run}>
          {isRunning && <Loader2 className="animate-spin" />}
          {isRunning ? 'Listening to the song…' : 'Make the light show'}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          {!hasAudio && 'Add a song first.'}
          {hasAudio && !hasLights && 'Choose at least one light.'}
          {hasAudio && hasLights && 'Replaces blocks only where you chose above.'}
        </p>
      </div>
    </>
  );
}
