import { Music, Upload, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { Section } from './section';

type Props = {
  /** Undefined while nothing is open. */
  name?: string;
  invitation: string;
  hint: string;
  onPick: () => void;
  onClose: () => void;
  /** More about the opened song. */
  children?: ReactNode;
};

export function SongSection({ name, invitation, hint, onPick, onClose, children }: Props) {
  return (
    <Section tourId="song" title="Song" meta={!name && 'stays in your browser'}>
      {name ? (
        <>
          <div className="flex items-center gap-2 rounded-xl border bg-surface py-1.5 pl-3 pr-1.5">
            <Music className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate text-[13px]" title={name}>
              {name}
            </span>
            <Button variant="ghost" size="sm" onClick={onPick}>
              Replace
            </Button>
            <IconButton title="Close audio" Icon={X} onClick={onClose} />
          </div>
          {children}
        </>
      ) : (
        <button
          type="button"
          onClick={onPick}
          className="flex flex-col items-center gap-1 rounded-xl border border-dashed border-line-strong bg-white/1.5 px-3 py-4 outline-none transition-colors hover:border-signal hover:bg-signal/15 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Upload className="mb-1 size-4 text-muted-foreground" />
          <span className="text-[13px] font-medium">{invitation}</span>
          <span className="font-mono text-[11px] text-muted-foreground">{hint}</span>
        </button>
      )}
    </Section>
  );
}
