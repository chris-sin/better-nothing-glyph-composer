import fileDownload from 'js-file-download';
import { EllipsisVertical } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import { GenerateDialog } from '@/components/dialogs/generate_dialog';
import { WatermarkDialog } from '@/components/dialogs/watermark_dialog';
import { Dialog } from '@/components/ui/dialog';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarTrigger
} from '@/components/ui/menubar';
import { generateCSV } from '@/lib/csv';
import { pickFile } from '@/lib/files';
import { showError } from '@/lib/notify';
import { getDateTime } from '@/lib/time';
import { importProject, useAppStore } from '@/store';

const kDialogs = {
  generate: GenerateDialog,
  watermark: WatermarkDialog
};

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

export function MoreMenu() {
  const [dialog, setDialog] = useState<keyof typeof kDialogs | null>(null);
  const hasAudio = useAppStore((state) => state.audioDuration > 0);
  const Content = dialog && kDialogs[dialog];
  const close = () => setDialog(null);

  const entries: [content: ReactNode, onSelect: () => void][] = [
    ['Generate Glyphs (Advanced)', () => setDialog('generate')],
    [
      <>
        Embed Custom Watermark&nbsp;<span className="font-[ndot]">;)</span>
      </>,
      () => setDialog('watermark')
    ],
    ['Import Project (.json)', openProject],
    ['Export Project (.json)', saveProject],
    ['Export Glyph Data (.csv) for custom ROMs', saveCSV]
  ];

  return (
    <>
      <Menubar className="h-8 rounded-full p-0">
        <MenubarMenu>
          <MenubarTrigger className="rounded-full p-2" aria-label="More options">
            <EllipsisVertical className="size-4" />
          </MenubarTrigger>
          <MenubarContent align="end">
            {entries.map(([content, onSelect], i) => (
              <MenubarItem key={i} onSelect={onSelect} disabled={!hasAudio}>
                {content}
              </MenubarItem>
            ))}
            {!hasAudio && (
              <p className="border-t px-2 pb-1 pt-2 text-xs text-muted-foreground">
                Add a song to use these.
              </p>
            )}
          </MenubarContent>
        </MenubarMenu>
      </Menubar>
      <Dialog open={dialog !== null} onOpenChange={close}>
        {Content && <Content onDone={close} />}
      </Dialog>
    </>
  );
}
