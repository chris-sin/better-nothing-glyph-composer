import fileDownload from 'js-file-download';
import { useState } from 'react';
import { MoreMenu, WatermarkEntry } from '@/components/app/more_menu';
import { WatermarkDialog } from '@/components/dialogs/watermark_dialog';
import { Dialog } from '@/components/ui/dialog';
import { pickFile } from '@/lib/files';
import { showError } from '@/lib/notify';
import { getDateTime } from '@/lib/time';
import type { MatrixEditor } from '../hooks/use_matrix_editor';
import { FPS } from '../lib/matrix';
import { readProject, saveProject } from '../lib/project_file';

export function MatrixMoreMenu({ editor }: { editor: MatrixEditor }) {
  const { phone, matrix, show, history, media, playback } = editor;
  const [isSigning, setIsSigning] = useState(false);
  const download = (data: string, extension: string) =>
    fileDownload(data, `${phone}_glyph_data_${getDateTime()}.${extension}`);

  const openProject = async () => {
    const file = await pickFile('.json');
    if (!file) return;
    try {
      history.commit(readProject(await file.text(), matrix), 'Import project');
    } catch (error) {
      showError('Could not open this project', error instanceof Error ? error.message : '');
    }
  };

  return (
    <>
      <MoreMenu
        isDisabled={!media || media.isDemo === true}
        entries={[
          [<WatermarkEntry key="watermark" />, () => setIsSigning(true)],
          ['Import Project (.json)', openProject],
          ['Export Project (.json)', () => download(saveProject(show, matrix), 'json')],
          ['Export Glyph Data (.csv) for custom ROMs', () => download(editor.getCsv(), 'csv')]
        ]}
      />
      <Dialog open={isSigning} onOpenChange={setIsSigning}>
        {isSigning && (
          <WatermarkDialog
            duration={(playback.frameCount / FPS) * 1000}
            onDone={() => setIsSigning(false)}
          />
        )}
      </Dialog>
    </>
  );
}
