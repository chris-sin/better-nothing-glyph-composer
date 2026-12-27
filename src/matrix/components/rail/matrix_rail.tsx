import { CircleQuestionMark, Plus, SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { FieldRow } from '@/components/rail/field_row';
import { Section } from '@/components/rail/section';
import { SidePanel } from '@/components/rail/side_panel';
import { SongSection } from '@/components/rail/song_section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { sanitizeFilename } from '@/lib/ffmpeg_service';
import type { MatrixEditor } from '../../hooks/use_matrix_editor';
import { EffectSettings } from './effect_settings';
import { MatrixHelp } from './matrix_help';
import { PictureSection } from './picture_section';

export type MatrixTab = 'Create' | 'Settings' | 'Help';
type Props = {
  editor: MatrixEditor;
  onPick: () => void;
  /** Opened by the tour. */
  tourTab?: MatrixTab;
  onStartTour: () => void;
};

function FilenameField({ editor }: { editor: MatrixEditor }) {
  return (
    <FieldRow id="filename" label="File name">
      <Input
        id="filename"
        className="h-8 w-52 font-mono text-xs"
        value={editor.filename}
        onChange={({ target }) => editor.setFilename(sanitizeFilename(target.value))}
      />
    </FieldRow>
  );
}

function DrawingSettings({ editor: { show, history } }: { editor: MatrixEditor }) {
  return (
    <Section title="Drawings" meta={`${show.drawings.size} frames`}>
      <FieldRow id="hides-effect" label="Drawings on black">
        <Switch
          id="hides-effect"
          checked={show.hidesEffect}
          onCheckedChange={(hidesEffect) =>
            history.commit({ hidesEffect }, hidesEffect ? 'Draw on black' : 'Draw over the effect')
          }
        />
      </FieldRow>
      <Button
        variant="outline"
        size="sm"
        disabled={show.drawings.size === 0}
        onClick={() => history.commit({ drawings: new Map() }, 'Delete all drawings')}
      >
        Delete all drawings
      </Button>
    </Section>
  );
}

/** The side panel of the matrix editor. */
export function MatrixRail({ editor, onPick, tourTab, onStartTour }: Props) {
  const [tab, setTab] = useState<MatrixTab>('Create');
  const { media, effect, source } = editor;

  return (
    <SidePanel<MatrixTab>
      tab={tourTab ?? tab}
      onChangeTab={setTab}
      isForcedOpen={tourTab !== undefined}
      tabs={[
        {
          name: 'Create',
          Icon: Plus,
          content: (
            <>
              <SongSection
                name={media && !media.isDemo ? media.name : undefined}
                invitation="Drop a song or video, or click to browse"
                hint="mp3, wav, flac, mp4, webm or a glyph .ogg"
                onPick={onPick}
                onClose={editor.close}
              >
                <FilenameField editor={editor} />
              </SongSection>
              {effect && <EffectSettings editor={editor} effect={effect} />}
              {source === 'video' && <PictureSection editor={editor} />}
              {!effect && source !== 'video' && (
                <Section title="Effect">
                  <p className="text-[13px] leading-relaxed text-muted-foreground">
                    Pick a light effect below, or draw every frame yourself.
                  </p>
                </Section>
              )}
            </>
          )
        },
        {
          name: 'Settings',
          Icon: SlidersHorizontal,
          content: (
            <>
              <DrawingSettings editor={editor} />
              {source !== 'video' && <PictureSection editor={editor} />}
              <Section title="Tour">
                <Button variant="outline" onClick={onStartTour}>
                  Show me around again
                </Button>
              </Section>
            </>
          )
        },
        { name: 'Help', Icon: CircleQuestionMark, content: <MatrixHelp /> }
      ]}
    />
  );
}
