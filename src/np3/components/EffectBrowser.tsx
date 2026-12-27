import { type MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { CATEGORIES, EFFECTS } from '../effects';
import type { Effect } from '../effects/effect';
import type { EffectParams } from '../effects/params';
import { useDebounced } from '../hooks/useDebounced';
import type { AudioAnalysis } from '../lib/audio_analysis';
import { createToneMap, type DisplaySettings } from '../lib/display_settings';
import { CLIP_SECONDS, createClipRecorder } from '../lib/effect_clips';
import { matchesQuery } from '../lib/search';
import Chip from '@/components/ui/chip';
import EffectTile from './EffectTile';
import SearchField from './SearchField';

const SEARCH_DELAY_MS = 250;
const SETTINGS_DELAY_MS = 500;
const LIVE_KEY = 'np3-live-previews';

interface EffectBrowserProps {
  analysis: AudioAnalysis;
  selectedId?: string;
  paramsOf: (effect: Effect) => EffectParams;
  text: string;
  coverFile: File;
  settings: DisplaySettings;
  currentFrame: () => number;
  onSelect: (effectId: string) => void;
}

/** Every effect with a preview made from the opened song. */
export default function EffectBrowser({
  analysis,
  selectedId,
  paramsOf,
  text,
  coverFile,
  settings,
  currentFrame,
  onSelect
}: EffectBrowserProps) {
  const list = useRef<HTMLDivElement>(null);
  const [isLive, setIsLive] = useState(() => localStorage.getItem(LIVE_KEY) === 'on');
  const [typed, setTyped] = useState('');
  const settled = useDebounced(typed, SEARCH_DELAY_MS);
  const query = typed.trim() && settled;

  const recordClip = useMemo(() => createClipRecorder(analysis), [analysis]);
  const chosen = useMemo(
    () => ({
      text,
      coverFile,
      toneMap: createToneMap(settings),
      params: new Map(EFFECTS.map((effect) => [effect.id, paramsOf(effect)]))
    }),
    [text, coverFile, settings, paramsOf]
  );
  const { params, ...shown } = useDebounced(chosen, SETTINGS_DELAY_MS);
  const { toneMap } = shown;
  const source = useMemo(
    () => ({
      ...{ analysis, recordClip, isLive, currentFrame },
      ...{ text: shown.text, coverFile: shown.coverFile, toneMap }
    }),
    [analysis, recordClip, isLive, currentFrame, shown.text, shown.coverFile, toneMap]
  );

  const sections = useMemo(
    () =>
      CATEGORIES.map(({ name, effects }) => ({
        name,
        effects: effects.filter((effect) =>
          matchesQuery(query, effect.name, name, effect.description)
        )
      })).filter(({ effects }) => effects.length > 0),
    [query]
  );

  const scrollTo = (selector: string, block: 'start' | 'nearest') => {
    const target = list.current?.querySelector(selector);
    if (!list.current || !target) return;
    const [outer, inner] = [list.current, target].map((element) => element.getBoundingClientRect());
    const isVisible = inner.top >= outer.top && inner.bottom <= outer.bottom;
    // Not `scrollIntoView`, which would scroll the page as well.
    if (block === 'start' || !isVisible) list.current.scrollTop += inner.top - outer.top;
  };

  useEffect(() => {
    if (list.current) list.current.scrollTop = 0;
  }, [query]);
  useEffect(() => scrollTo('[aria-pressed=true]', 'nearest'), [selectedId]);

  const toggleLive = (next: boolean) => {
    setIsLive(next);
    localStorage.setItem(LIVE_KEY, next ? 'on' : 'off');
  };

  /** One handler for all tiles, so that they don't render again while the song plays. */
  const selectClicked = ({ target }: MouseEvent) => {
    const tile = (target as Element).closest<HTMLElement>('[data-effect]');
    if (tile?.dataset.effect) onSelect(tile.dataset.effect);
  };

  return (
    <section
      aria-label="Light effects"
      className="flex h-160 min-h-0 flex-col gap-4 rounded-3xl bg-panel p-5 xl:h-auto"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="font-[ndot] text-xl tracking-wide">Light effects</h3>
          <p className="text-xs text-label">
            {isLive
              ? 'Live: every preview follows the song as it plays'
              : `${CLIP_SECONDS} second loops from the loudest part of your song`}
          </p>
        </div>
        <label className="flex shrink-0 items-center gap-2 text-xs">
          Live previews
          <Switch checked={isLive} onCheckedChange={toggleLive} />
        </label>
      </div>
      <SearchField label="Search light effects" value={typed} onChange={setTyped} />
      <div role="group" aria-label="Effect categories" className="flex flex-wrap gap-2">
        {sections.map(({ name, effects }) => (
          <Chip
            key={name}
            aria-label={name}
            onClick={() => scrollTo(`[data-category="${name}"]`, 'start')}
          >
            {name} <span className="text-label">{effects.length}</span>
          </Chip>
        ))}
      </div>
      <div ref={list} onClick={selectClicked} className="min-h-0 flex-1 overflow-y-auto pr-2">
        {sections.length === 0 && (
          <p className="py-8 text-center text-sm text-label">
            Nothing matches “{query.trim()}”. Try another word, like beat, ring or retro.
          </p>
        )}
        {sections.map(({ name, effects }) => (
          <div key={name} data-category={name} className="pb-6">
            <h4 className="pb-3 text-sm text-label">
              {name} · {effects.length}
            </h4>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-x-3 gap-y-5">
              {effects.map((effect) => (
                <EffectTile
                  key={effect.id}
                  effect={effect}
                  params={params.get(effect.id)!}
                  source={source}
                  isSelected={effect.id === selectedId}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
