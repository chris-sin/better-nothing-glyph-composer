import { Redo2, Repeat, Undo2 } from 'lucide-react';
import { CommandBar } from '@/components/transport/command_bar';
import { PlaybackControls } from '@/components/transport/playback_controls';
import { Segmented } from '@/components/ui/segmented';
import { withModifier } from '@/lib/keyboard';
import type { MatrixEditor } from '../hooks/use_matrix_editor';
import { FPS } from '../lib/matrix';
import { Scrubber } from './scrubber';

export type Panel = 'effects' | 'frames';

type Props = { editor: MatrixEditor; panel: Panel; onChangePanel: (panel: Panel) => void };

/** Playback, undo and the choice of what is below: effects, or single frames to draw on. */
export function MatrixTransport({ editor, panel, onChangePanel }: Props) {
  const { playback, history, media } = editor;
  const { isPlaying, speed, isLooping, frameCount } = playback;

  return (
    <div
      data-tour="tools"
      className="flex shrink-0 flex-col gap-2 px-3 py-2 max-lg:border-t sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <PlaybackControls
          {...{ isPlaying, speed }}
          isDisabled={!media}
          duration={frameCount / FPS}
          getSeconds={() => playback.getFrame() / FPS}
          onToggle={playback.toggle}
          onJump={(progress) => playback.seek(progress * frameCount)}
          onChangeSpeed={playback.setSpeed}
        />
        <Segmented<Panel>
          label="Panel"
          value={panel}
          options={[
            { value: 'effects', label: 'Effects' },
            { value: 'frames', label: 'Draw frames' }
          ]}
          onChange={onChangePanel}
        />
        <div className="flex gap-3">
          <CommandBar
            groups={[
              [
                {
                  label: 'Undo',
                  Icon: Undo2,
                  shortcut: withModifier('Z'),
                  detail: history.undoable,
                  isEnabled: history.undoable !== undefined,
                  onClick: history.undo
                },
                {
                  label: 'Redo',
                  Icon: Redo2,
                  shortcut: withModifier('Y'),
                  detail: history.redoable,
                  isEnabled: history.redoable !== undefined,
                  onClick: history.redo
                }
              ],
              [
                {
                  label: 'Loop',
                  Icon: Repeat,
                  shortcut: 'L',
                  isEnabled: media !== null,
                  isOn: isLooping,
                  onClick: () => playback.setIsLooping(!isLooping)
                }
              ]
            ]}
          />
        </div>
      </div>
      <Scrubber editor={editor} />
    </div>
  );
}
