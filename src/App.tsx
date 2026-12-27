import { useLocation } from 'wouter';
import { changePhone } from './components/app/change_phone';
import { EditorShell } from './components/app/editor_shell';
import { TimelineMoreMenu } from './components/app/timeline_more_menu';
import { TopBar } from './components/app/top_bar';
import { ExportDialog } from './components/dialogs/export_dialog';
import { TrimDialog } from './components/dialogs/trim_dialog';
import { Rail } from './components/rail/rail';
import { Stage } from './components/stage/stage';
import { TimelinePanel } from './components/timeline/timeline_panel';
import { Tour } from './components/tour/tour';
import { useTour } from './components/tour/use_tour';
import { useAudioProject } from './hooks/use_audio_project';
import { useKeyboardShortcuts } from './hooks/use_keyboard_shortcuts';
import { useTapRecording } from './hooks/use_tap_recording';
import { useAppStore } from './store';

/** Timeline editor for every phone without a matrix. */
export default function App() {
  const { pickedFile, song: ownSong, exportState, ...project } = useAudioProject();
  const phone = useAppStore((state) => state.phoneModel);
  const demo = useTour((state) => state.demo);
  const [, setLocation] = useLocation();
  const song = ownSong ?? demo;
  const pick = (file?: File) => {
    // Takes its demo away. Those who bring a song have found their way.
    useTour.getState().close();
    return project.pick(file);
  };
  useKeyboardShortcuts(song !== null);
  useTapRecording(song !== null);

  return (
    <EditorShell
      onDropFile={pick}
      hasWork={ownSong !== null}
      topBar={
        <TopBar
          phone={phone}
          onChangePhone={(id) =>
            changePhone(id, (path) => {
              project.discard();
              setLocation(path);
            })
          }
          menu={<TimelineMoreMenu />}
          canExport={song !== null}
          onExport={project.save}
        />
      }
      rail={<Rail song={song} onPick={() => pick()} onClose={project.close} />}
    >
      <Stage title={song?.name ?? 'Drop a song to start'} />
      <TimelinePanel song={song} onPick={() => pick()} onError={project.fail} />
      <Tour />
      {pickedFile && (
        <TrimDialog file={pickedFile} onCancel={project.cancelPick} onDone={project.open} />
      )}
      {exportState !== 'idle' && (
        <ExportDialog isSaving={exportState === 'saving'} onClose={project.closeExport} />
      )}
    </EditorShell>
  );
}
