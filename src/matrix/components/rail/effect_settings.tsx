import { RotateCcw } from 'lucide-react';
import { Section } from '@/components/rail/section';
import { Button } from '@/components/ui/button';
import ParamControl from '@/components/ui/param-control';
import { Picker } from '@/components/ui/picker';
import { CATEGORIES, EFFECTS } from '../../effects';
import { defaultParams, type Effect } from '../../effects/effect';
import { type EffectParams, isInUse, type ParamGroup } from '../../effects/params';
import type { MatrixEditor } from '../../hooks/use_matrix_editor';
import { changeParams, paramsOf } from '../../lib/show';
import { EffectContent } from './effect_content';
import { TransitionPreview } from './transition_preview';

const GROUPS: { group: ParamGroup; title: string; meta?: string }[] = [
  { group: 'shape', title: 'This effect' },
  { group: 'look', title: 'Look', meta: 'for all effects' },
  { group: 'music', title: 'Music sync' },
  { group: 'transition', title: 'In and out', meta: 'for all effects' }
];

const OPTIONS = CATEGORIES.flatMap(({ name: group, effects }) =>
  effects.map(({ id, name, description }) => ({
    value: id,
    label: name,
    detail: description,
    group
  }))
);

/** The settings of the picked effect: its own and the ones that every effect has. */
export function EffectSettings({ editor, effect }: { editor: MatrixEditor; effect: Effect }) {
  const { show, history } = editor;
  const params = paramsOf(show, effect);
  const index = EFFECTS.indexOf(effect);
  const change = (next: EffectParams, name: string) =>
    history.commit((all) => changeParams(all, effect, next), name, name);

  const all = Object.entries(effect.params);
  const isChanged = all.some(([name, { initial }]) => params[name] !== initial);

  return (
    <div role="region" aria-label="Effect settings">
      <Section title="Effect" meta={`${index + 1} / ${EFFECTS.length}`}>
        <Picker
          label="Effect"
          value={effect.id}
          options={OPTIONS}
          onChange={(effectId) => history.commit({ effectId }, 'Change effect')}
          showsDetail
        />
        {effect.shows && <EffectContent editor={editor} shows={effect.shows} />}
      </Section>
      {GROUPS.map(({ group, title, meta }) => {
        const shown = all.filter(([, param]) => param.group === group && isInUse(param, params));
        if (shown.length === 0) return null;
        return (
          <Section key={group} title={title} meta={meta}>
            <div className="flex flex-col gap-4">
              {shown.map(([name, param]) => (
                <ParamControl
                  key={name}
                  param={param}
                  value={params[name]}
                  onChange={(value) =>
                    change({ ...params, [name]: value }, `Change ${param.label.toLowerCase()}`)
                  }
                />
              ))}
              {group === 'transition' && <TransitionPreview editor={editor} params={params} />}
            </div>
          </Section>
        );
      })}
      <div className="px-4.5 py-4">
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          disabled={!isChanged}
          onClick={() => change(defaultParams(effect), 'Reset effect')}
        >
          <RotateCcw /> Reset all
        </Button>
      </div>
    </div>
  );
}
