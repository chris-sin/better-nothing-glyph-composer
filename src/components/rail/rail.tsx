import { AudioWaveform, CircleQuestionMark, Plus, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { useTour, useTourStep } from '@/components/tour/use_tour';
import { Button } from '@/components/ui/button';
import type { Song } from '@/hooks/use_audio_project';
import { AddSection } from './add_section';
import { AutoTab } from './auto/auto_tab';
import { HelpTab } from './help_tab';
import { Section } from './section';
import { SelectionSection } from './selection_section';
import { SettingsField } from './settings_field';
import { kSettingsGroups } from './settings_schema';
import { SidePanel } from './side_panel';
import { SongSection } from './song_section';

type Tab = 'Create' | 'Auto' | 'Settings' | 'Help';
type Props = { song: Song | null; onPick: () => void; onClose: () => void };

/** The side panel of the timeline editor. */
export function Rail({ song, onPick, onClose }: Props) {
  const [chosenTab, setTab] = useState<Tab>('Create');
  // The tour only borrows the panel: afterwards it is as it was.
  const tourTab = useTourStep()?.tab as Tab | undefined;

  return (
    <SidePanel<Tab>
      tab={tourTab ?? chosenTab}
      onChangeTab={setTab}
      isForcedOpen={tourTab !== undefined}
      tabs={[
        {
          name: 'Create',
          Icon: Plus,
          content: (
            <>
              <SongSection
                name={song?.name}
                invitation="Drop a song or click to browse"
                hint="mp3, wav, flac, m4a or a glyph .ogg"
                {...{ onPick, onClose }}
              />
              <Section title="Make it for me" meta="then edit it">
                <Button variant="outline" onClick={() => setTab('Auto')}>
                  Open auto mode
                </Button>
              </Section>
              <AddSection />
              <SelectionSection />
            </>
          )
        },
        { name: 'Auto', Icon: AudioWaveform, content: <AutoTab /> },
        {
          name: 'Settings',
          Icon: SlidersHorizontal,
          content: (
            <>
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
            </>
          )
        },
        { name: 'Help', Icon: CircleQuestionMark, content: <HelpTab /> }
      ]}
    />
  );
}
