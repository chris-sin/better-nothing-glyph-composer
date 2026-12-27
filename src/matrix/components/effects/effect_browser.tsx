import { Ban, Film, Shuffle } from 'lucide-react';
import { type MouseEvent, useEffect, useMemo, useRef, useState } from 'react';
import Chip from '@/components/ui/chip';
import { IconButton } from '@/components/ui/icon-button';
import { Switch } from '@/components/ui/switch';
import { CATEGORIES, EFFECTS } from '../../effects';
import { useDebounced } from '../../hooks/use_debounced';
import type { MatrixEditor } from '../../hooks/use_matrix_editor';
import { CLIP_SECONDS } from '../../lib/effect_clips';
import { matchesQuery } from '@/lib/search';
import { EffectTile } from './effect_tile';
import { SearchField } from '@/components/ui/search-field';
import { useTileSource } from './use_tile_source';

const SEARCH_DELAY_MS = 250;
const LIVE_KEY = 'matrix-live-previews';

/** Every effect with a preview made from the opened song. */
export function EffectBrowser({ editor }: { editor: MatrixEditor }) {
  const { media, show, history, hasOwnLight } = editor;
  const selectedId = show.effectId;
  const list = useRef<HTMLDivElement>(null);
  const [isLive, setIsLive] = useState(() => localStorage.getItem(LIVE_KEY) === 'on');
  const [typed, setTyped] = useState('');
  const settled = useDebounced(typed, SEARCH_DELAY_MS);
  const query = typed.trim() && settled;
  const tiles = useTileSource(editor, isLive);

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
  const isLoaded = tiles !== null;
  useEffect(() => scrollTo('[aria-pressed=true]', 'nearest'), [selectedId, isLoaded]);

  const select = (effectId: string | null) => history.commit({ effectId }, 'Change effect');
  const surprise = () => {
    const others = EFFECTS.filter(({ id }) => id !== selectedId);
    select(others[Math.floor(Math.random() * others.length)].id);
  };
  const toggleLive = (next: boolean) => {
    setIsLive(next);
    localStorage.setItem(LIVE_KEY, next ? 'on' : 'off');
  };

  /** One handler for all tiles, so that they don't render again while the song plays. */
  const selectClicked = ({ target }: MouseEvent) => {
    const tile = (target as Element).closest<HTMLElement>('[data-effect]');
    if (tile?.dataset.effect) select(tile.dataset.effect);
  };

  const ownLight = media?.kind === 'video' ? 'The video itself' : 'The light in the file';

  return (
    <section aria-label="Light effects" className="flex min-h-0 flex-1 flex-col gap-3 pt-3">
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 px-3 sm:px-6">
        <SearchField label="Search light effects" value={typed} onChange={setTyped} />
        <Chip aria-pressed={!selectedId} onClick={() => select(null)}>
          <span className="flex items-center gap-1.5">
            {hasOwnLight ? <Film className="size-3.5" /> : <Ban className="size-3.5" />}
            {hasOwnLight ? ownLight : 'No effect'}
          </span>
        </Chip>
        <IconButton title="Surprise me with another effect" Icon={Shuffle} onClick={surprise} />
        <label
          className="flex shrink-0 items-center gap-2 text-xs"
          title={
            isLive
              ? 'Every preview follows the song as it plays'
              : `Previews loop the loudest ${CLIP_SECONDS} seconds of your song`
          }
        >
          Live previews
          <Switch checked={isLive} onCheckedChange={toggleLive} />
        </label>
      </div>
      <div
        role="group"
        aria-label="Effect categories"
        className="flex shrink-0 gap-2 overflow-x-auto px-3 sm:px-6"
      >
        {sections.map(({ name, effects }) => (
          <Chip
            key={name}
            aria-label={name}
            className="py-1"
            onClick={() => scrollTo(`[data-category="${name}"]`, 'start')}
          >
            {name} <span className="text-muted-foreground">{effects.length}</span>
          </Chip>
        ))}
      </div>
      <div
        ref={list}
        onClick={selectClicked}
        className="min-h-0 flex-1 overflow-y-auto px-3 max-lg:h-[60dvh] max-lg:flex-none sm:px-6"
      >
        {sections.length === 0 && (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Nothing matches “{query.trim()}”. Try another word, like beat, ring or retro.
          </p>
        )}
        {tiles &&
          sections.map(({ name, effects }) => (
            <div key={name} data-category={name} className="pb-6">
              <h3 className="pb-2.5 text-[13px] font-semibold">{name}</h3>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-x-3 gap-y-4">
                {effects.map((effect) => (
                  <EffectTile
                    key={effect.id}
                    effect={effect}
                    params={tiles.params.get(effect.id)!}
                    source={tiles.source}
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
