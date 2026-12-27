import { useState } from 'react';
import { useLocation } from 'wouter';
import { changePhone, kMatrixPaths } from '@/components/app/change_phone';
import { EditorShell } from '@/components/app/editor_shell';
import { TopBar } from '@/components/app/top_bar';
import { ExportDialog } from '@/components/dialogs/export_dialog';
import { TrimDialog } from '@/components/dialogs/trim_dialog';
import { ResizeHandle } from '@/components/stage/resize_handle';
import { Button } from '@/components/ui/button';
import { TourOverlay } from '@/components/tour/tour_overlay';
import { type DeviceId, isMatrixPhone, type MatrixDeviceId } from '@/lib/devices';
import { pickFile } from '@/lib/files';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store';
import { CropDialog } from './components/crop_dialog';
import { EffectBrowser } from './components/effects/effect_browser';
import { FramesPanel } from './components/frames/frames_panel';
import { MatrixMoreMenu } from './components/matrix_more_menu';
import { MatrixTransport, type Panel } from './components/matrix_transport';
import { MatrixRail } from './components/rail/matrix_rail';
import { MatrixStage } from './components/stage/matrix_stage';
import { useDrawTools } from './hooks/use_draw_tools';
import { useMatrixEditor } from './hooks/use_matrix_editor';
import { useMatrixTour } from './hooks/use_matrix_tour';
import { useShortcuts } from './hooks/use_shortcuts';

/** Editor for the phones with a Glyph Matrix: effects that follow the song, and drawn frames. */
export default function MatrixPage({ phone }: { phone: MatrixDeviceId }) {
  const tour = useMatrixTour();
  const editor = useMatrixEditor(phone, tour.index !== null);
  const tools = useDrawTools(editor);
  const [chosenPanel, setPanel] = useState<Panel>('effects');
  const panel = tour.step?.panel ?? chosenPanel;
  const isDrawing = panel === 'frames';
  const isFloating = useAppStore((state) => state.settings.isPhoneFloating);
  const [, setLocation] = useLocation();
  useShortcuts(editor, tools, isDrawing && editor.canPlay);

  const { files, hasSong, canPlay } = editor;
  const { picked, cancelPick } = files;

  const changeTo = async (next: DeviceId) => {
    if (isMatrixPhone(next)) {
      if (await editor.preparePhone(next)) setLocation(kMatrixPaths[next]);
      return;
    }
    if (!(await editor.canRemoveDrawings('Leave this editor?', 'Remove and leave'))) return;
    await changePhone(next);
    setLocation('/');
  };
  const pick = async () => {
    const file = await pickFile('audio/*,video/*,.ogg,.opus,.flac,.m4a');
    if (file) void editor.pickFile(file);
  };

  return (
    <EditorShell
      onDropFile={editor.pickFile}
      hasWork={hasSong || editor.show.drawings.size > 0}
      topBar={
        <TopBar
          phone={phone}
          onChangePhone={changeTo}
          menu={<MatrixMoreMenu editor={editor} />}
          canExport={hasSong && editor.isReady}
          onExport={editor.save}
        />
      }
      rail={
        <MatrixRail
          editor={editor}
          onPick={pick}
          tourTab={tour.step?.tab}
          onStartTour={tour.start}
        />
      }
    >
      <MatrixStage editor={editor} tools={isDrawing && canPlay ? tools : null} />
      <ResizeHandle label="Panel height" isHidden={isFloating} />
      <MatrixTransport editor={editor} panel={panel} onChangePanel={setPanel} />
      <div
        data-tour="matrix-panel"
        className={cn(
          'flex min-h-0 flex-col border-t',
          isFloating ? 'flex-1' : 'shrink-0 lg:h-(--panel-height)'
        )}
      >
        {!isDrawing && <EffectBrowser editor={editor} />}
        {isDrawing && canPlay && <FramesPanel editor={editor} tools={tools} />}
        {isDrawing && !canPlay && (
          <div className="flex min-h-40 flex-1 flex-col items-center justify-center gap-3 p-4 text-center">
            <p className="text-sm">The frames of your song go here, to draw on each of them.</p>
            <Button onClick={pick}>Choose a song</Button>
          </div>
        )}
      </div>

      {tour.index !== null && <TourOverlay {...tour} step={tour.index} isDemo={false} />}
      {picked?.type.startsWith('video/') && (
        <CropDialog
          file={picked}
          onCancel={cancelPick}
          onDone={(crop) => files.openVideo(picked, crop)}
        />
      )}
      {picked && !picked.type.startsWith('video/') && (
        <TrimDialog
          file={picked}
          onCancel={cancelPick}
          onDone={(trimmed, start) => files.openSong(picked, trimmed, start)}
        />
      )}
      {editor.exportState !== 'idle' && (
        <ExportDialog isSaving={editor.exportState === 'saving'} onClose={editor.closeExport} />
      )}
    </EditorShell>
  );
}
