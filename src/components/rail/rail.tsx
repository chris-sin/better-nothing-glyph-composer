import {
  AudioWaveform,
  CircleQuestionMark,
  type LucideIcon,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  SlidersHorizontal
} from 'lucide-react';
import { Tabs } from 'radix-ui';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import type { Song } from '@/hooks/use_audio_project';
import { useTour, useTourStep } from '@/components/tour/use_tour';
import { cn } from '@/lib/utils';
import { AddSection } from './add_section';
import { AutoTab } from './auto/auto_tab';
import { HelpTab } from './help_tab';
import { Section } from './section';
import { SelectionSection } from './selection_section';
import { SettingsField } from './settings_field';
import { kSettingsGroups } from './settings_schema';
import { SongSection } from './song_section';

const kTabs: Record<string, LucideIcon> = {
  Create: Plus,
  Auto: AudioWaveform,
  Settings: SlidersHorizontal,
  Help: CircleQuestionMark
};

type Props = { song: Song | null; onPick: () => void; onClose: () => void };

/**
 * The side panel: everything that is not the phone or the timeline. Collapsed, its tabs stay as a
 * strip of icons, and any of them opens it again.
 */
export function Rail(props: Props) {
  const [chosenTab, setTab] = useState('Create');
  const [isExpanded, setIsOpen] = useState(true);
  // The tour only borrows the panel: afterwards it is as it was.
  const tourTab = useTourStep()?.tab;
  const tab = tourTab ?? chosenTab;
  const isOpen = isExpanded || tourTab !== undefined;

  return (
    <Tabs.Root
      value={tab}
      onValueChange={setTab}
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
          {Object.entries(kTabs).map(([name, Icon]) => (
            <Tabs.Trigger
              key={name}
              value={name}
              aria-label={name}
              title={isOpen ? undefined : name}
              onClick={() => setIsOpen(true)}
              className={cn(
                '-mb-px border-b-2 border-transparent py-3 text-[13px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring',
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
          onClick={() => setIsOpen(!isOpen)}
        />
      </div>
      <div
        data-tour="panel"
        className={cn('lg:min-h-0 lg:flex-1 lg:overflow-y-auto', !isOpen && 'hidden')}
      >
        <Tabs.Content value="Create">
          <SongSection {...props} />
          <Section title="Make it for me" meta="then edit it">
            <Button variant="outline" onClick={() => setTab('Auto')}>
              Open auto mode
            </Button>
          </Section>
          <AddSection />
          <SelectionSection />
        </Tabs.Content>
        <Tabs.Content value="Auto">
          <AutoTab />
        </Tabs.Content>
        <Tabs.Content value="Settings">
          {kSettingsGroups.map(({ title, fields }) => (
            <Section key={title} title={title}>
              <div className="flex flex-col gap-1">
                {fields.map((field) => (
                  <SettingsField key={field.label} field={field} />
                ))}
              </div>
            </Section>
          ))}
          <Section title="Tour">
            <Button variant="outline" onClick={useTour.getState().start}>
              Show me around again
            </Button>
          </Section>
        </Tabs.Content>
        <Tabs.Content value="Help">
          <HelpTab />
        </Tabs.Content>
      </div>
    </Tabs.Root>
  );
}
