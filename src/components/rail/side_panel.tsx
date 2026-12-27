import { type LucideIcon, PanelRightClose, PanelRightOpen } from 'lucide-react';
import { Tabs } from 'radix-ui';
import { type ReactNode, useState } from 'react';
import { IconButton } from '@/components/ui/icon-button';
import { cn } from '@/lib/utils';

export type PanelTab<Name extends string = string> = {
  name: Name;
  Icon: LucideIcon;
  content: ReactNode;
};

type Props<Name extends string> = {
  tabs: PanelTab<Name>[];
  tab: Name;
  onChangeTab: (tab: Name) => void;
  /** Opened even if it was hidden, as the tour does to show something. */
  isForcedOpen: boolean;
};

/** The panel on the right. Hidden, its tabs stay as a strip of icons, and any of them opens it. */
export function SidePanel<Name extends string>(props: Props<Name>) {
  const { tabs, tab, onChangeTab, isForcedOpen } = props;
  const [isExpanded, setIsExpanded] = useState(true);
  const isOpen = isExpanded || isForcedOpen;

  return (
    <Tabs.Root
      value={tab}
      onValueChange={(next) => onChangeTab(next as Name)}
      className={cn(
        'flex shrink-0 flex-col bg-rail max-lg:border-t lg:min-h-0 lg:border-l',
        isOpen ? 'lg:w-90 xl:w-100' : 'lg:w-13'
      )}
    >
      <div
        className={cn(
          'flex shrink-0 items-center justify-between border-b pl-4.5 pr-2',
          !isOpen && 'lg:flex-col-reverse lg:justify-end lg:gap-2 lg:border-b-0 lg:p-2'
        )}
      >
        <Tabs.List className={cn('flex gap-5', !isOpen && 'lg:flex-col lg:gap-1')}>
          {tabs.map(({ name, Icon }) => (
            <Tabs.Trigger
              key={name}
              value={name}
              aria-label={name}
              title={isOpen ? undefined : name}
              onClick={() => setIsExpanded(true)}
              className={cn(
                '-mb-px border-b-2 border-transparent py-3 text-[13px] font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
                isOpen
                  ? 'data-[state=active]:border-foreground data-[state=active]:text-foreground'
                  : 'lg:mb-0 lg:rounded-lg lg:border-0 lg:p-2.5 lg:hover:bg-accent'
              )}
            >
              <Icon className={cn('hidden size-4', !isOpen && 'lg:block')} />
              <span className={cn(!isOpen && 'lg:hidden')}>{name}</span>
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <IconButton
          title={isOpen ? 'Hide the side panel' : 'Show the side panel'}
          Icon={isOpen ? PanelRightClose : PanelRightOpen}
          aria-expanded={isOpen}
          className="max-lg:rotate-90"
          onClick={() => setIsExpanded(!isOpen)}
        />
      </div>
      <div
        data-tour="panel"
        className={cn('lg:min-h-0 lg:flex-1 lg:overflow-y-auto', !isOpen && 'hidden')}
      >
        {tabs.map(({ name, content }) => (
          <Tabs.Content key={name} value={name}>
            {content}
          </Tabs.Content>
        ))}
      </div>
    </Tabs.Root>
  );
}
