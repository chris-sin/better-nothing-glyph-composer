import { useState } from 'react';
import { kAppVersion } from '@/lib/consts';
import { cn } from '@/lib/utils';

/** The words that flicker once the easter egg is on. */
const kWords = [
  { word: 'Better', flicker: 'flicker-vslow' },
  { word: 'Nothing' },
  { word: 'Glyph', flicker: 'flicker-slow' },
  { word: 'Composer' }
];

export function Brand() {
  const [isNeon, setIsNeon] = useState(false);
  const toggle = () => setIsNeon((value) => !value);
  return (
    <div className="flex min-w-0 items-center gap-2.5 max-lg:flex-1">
      <h1
        onDoubleClick={toggle}
        className={cn(
          'flex select-none gap-[0.6ch] overflow-hidden whitespace-nowrap font-[ndot] text-sm tracking-wide sm:text-xl',
          isNeon && 'neon'
        )}
      >
        {kWords.map(({ word, flicker }) => (
          <span key={word} className={cn(isNeon && flicker)}>
            {word}
          </span>
        ))}
      </h1>
      <button
        type="button"
        title="Double click me"
        onDoubleClick={toggle}
        className="border-l pl-3 font-mono text-[11px] text-muted-foreground max-xl:hidden"
      >
        v{kAppVersion}
      </button>
    </div>
  );
}
