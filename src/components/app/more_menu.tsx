import { EllipsisVertical } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarTrigger
} from '@/components/ui/menubar';

type Entry = [content: ReactNode, onSelect: () => void];

/** The menu at the top for what is needed less often. */
export function MoreMenu({ entries, isDisabled }: { entries: Entry[]; isDisabled: boolean }) {
  return (
    <Menubar className="h-8 rounded-full p-0">
      <MenubarMenu>
        <MenubarTrigger className="rounded-full p-2" aria-label="More options">
          <EllipsisVertical className="size-4" />
        </MenubarTrigger>
        <MenubarContent align="end">
          {entries.map(([content, onSelect], i) => (
            <MenubarItem key={i} onSelect={onSelect} disabled={isDisabled}>
              {content}
            </MenubarItem>
          ))}
          {isDisabled && (
            <p className="border-t px-2 pb-1 pt-2 text-xs text-muted-foreground">
              Add a song to use these.
            </p>
          )}
        </MenubarContent>
      </MenubarMenu>
    </Menubar>
  );
}

export const WatermarkEntry = () => (
  <>
    Embed Custom Watermark&nbsp;<span className="font-[ndot]">;)</span>
  </>
);
