import fileDownload from 'js-file-download';
import { useState } from 'react';
import { GenerateDialog } from '@/components/dialogs/generate_dialog';
import { WatermarkDialog } from '@/components/dialogs/watermark_dialog';
import { Dialog } from '@/components/ui/dialog';
import { generateCSV } from '@/lib/csv';
import { pickFile } from '@/lib/files';
import { showError } from '@/lib/notify';
import { getDateTime } from '@/lib/time';
import { importProject, useAppStore } from '@/store';
import { MoreMenu, WatermarkEntry } from './more_menu';

const download = (data: string, extension: string) =>
  fileDownload(
    data,
    `${useAppStore.getState().phoneModel}_glyph_data_${getDateTime()}.${extension}`
  );

async function openProject() {
  const file = await pickFile('.json');
  if (file) importProject(await file.text());
}

const saveProject = () => download(JSON.stringify(useAppStore.getState().items, null, 2), 'json');

function saveCSV() {
  const { items, audioDuration } = useAppStore.getState();
  const csv = generateCSV(items, audioDuration);
  if (csv) download(csv, 'csv');
  else showError('Export Error', 'The audio is not ready yet.', 1500);
}

/** The menu of the timeline editor and the dialogs it opens. */
export function TimelineMoreMenu() {
  const [dialog, setDialog] = useState<'generate' | 'watermark' | null>(null);
  const duration = useAppStore((state) => state.audioDuration);
  const close = () => setDialog(null);

  return (
    <>
      <MoreMenu
        isDisabled={duration === 0}
        entries={[
          ['Generate Glyphs (Advanced)', () => setDialog('generate')],
          [<WatermarkEntry key="watermark" />, () => setDialog('watermark')],
          ['Import Project (.json)', openProject],
          ['Export Project (.json)', saveProject],
          ['Export Glyph Data (.csv) for custom ROMs', saveCSV]
        ]}
      />
      <Dialog open={dialog !== null} onOpenChange={close}>
        {dialog === 'generate' && <GenerateDialog onDone={close} />}
        {dialog === 'watermark' && <WatermarkDialog duration={duration} onDone={close} />}
      </Dialog>
    </>
  );
}
