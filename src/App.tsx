import { type CSSProperties, useEffect } from 'react';
import { ConverterStatus } from './components/app/converter_status';
import { TopBar } from './components/app/top_bar';
import { ConfirmDialog } from './components/dialogs/confirm_dialog';
import { ExportDialog } from './components/dialogs/export_dialog';
import { TrimDialog } from './components/dialogs/trim_dialog';
import { Rail } from './components/rail/rail';
import { Stage } from './components/stage/stage';
import { TimelinePanel } from './components/timeline/timeline_panel';
import { Tour } from './components/tour/tour';
import { useTour } from './components/tour/use_tour';
import { Toaster } from './components/ui/sonner';
import { useAudioProject } from './hooks/use_audio_project';
import { useFileDrop } from './hooks/use_file_drop';
import { useKeyboardShortcuts } from './hooks/use_keyboard_shortcuts';
import { useTapRecording } from './hooks/use_tap_recording';

/** Asks before leaving the page. The browser decides on the wording. */
function useLeaveWarning(isActive: boolean) {
  useEffect(() => {
    if (!isActive) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isActive]);
}

/** Timeline editor for every phone but the Phone (3). */
export default function App() {
  const { pickedFile, song: ownSong, exportState, ...project } = useAudioProject();
  const demo = useTour((state) => state.demo);
  const song = ownSong ?? demo;
  const pick = (file?: File) => {
    // Takes its demo away. Those who bring a song have found their way.
    useTour.getState().close();
    return project.pick(file);
  };
  const isDragging = useFileDrop(pick);
  useLeaveWarning(ownSong !== null);
  useKeyboardShortcuts(song !== null);
  useTapRecording(song !== null);

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh">
      <Toaster visibleToasts={2} position="top-center" offset={70} duration={700} />
      <TopBar canExport={song !== null} onExport={project.save} onLeave={project.discard} />
      <ConverterStatus />
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <main
          className="relative flex min-w-0 flex-1 flex-col"
          style={{ '--timeline-height': '40%' } as CSSProperties}
        >
          <Stage title={song?.name ?? 'Drop a song to start'} />
          <TimelinePanel song={song} onPick={() => pick()} onError={project.fail} />
        </main>
        <Rail song={song} onPick={() => pick()} onClose={project.close} />
      </div>

      {isDragging && (
        <div className="pointer-events-none fixed inset-3 z-50 flex items-center justify-center rounded-2xl border-2 border-dashed border-signal bg-background/80 text-xl font-semibold">
          Drop it anywhere
        </div>
      )}
      <Tour />
      {pickedFile && (
        <TrimDialog file={pickedFile} onCancel={project.cancelPick} onDone={project.open} />
      )}
      {exportState !== 'idle' && (
        <ExportDialog isSaving={exportState === 'saving'} onClose={project.closeExport} />
      )}
      <ConfirmDialog />
    </div>
  );
}
