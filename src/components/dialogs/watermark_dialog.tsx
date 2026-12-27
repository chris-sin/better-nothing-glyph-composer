import fileDownload from 'js-file-download';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { pickFile } from '@/lib/files';
import { encodeGlyphData } from '@/lib/glyph_codec';
import { showError, showInfo } from '@/lib/notify';
import { kEmptyWatermark, session } from '@/lib/session';
import { getDateTime } from '@/lib/time';
import { DialogShell } from './dialog_shell';

/** The official composer shows five buttons, each with its own row of dots. */
const kRows = [0, 1, 2, 3, 4];

const isDotList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((dot) => /^\d+-[0-4]$/.test(dot));

/** Encodes "<milliseconds>-<button>" dots in playback order. */
function encodeDots(dots: Set<string>): string {
  if (dots.size === 0) return kEmptyWatermark;
  const sorted = [...dots].sort((a, b) => parseInt(a) - parseInt(b));
  return encodeGlyphData(sorted.join(','));
}

type Props = {
  /** Of the song, in milliseconds. */
  duration: number;
  onDone: () => void;
};

export function WatermarkDialog({ duration, onDone }: Props) {
  const seconds = Math.ceil(duration / 1000);
  const [dots, setDots] = useState(() => new Set(session.watermarkDots));

  const toggle = (dot: string) =>
    setDots((previous) => {
      const next = new Set(previous);
      if (!next.delete(dot)) next.add(dot);
      return next;
    });

  const importDots = async () => {
    const file = await pickFile('.json');
    if (!file) return;
    try {
      const data: unknown = JSON.parse(await file.text());
      if (!isDotList(data)) throw new Error('Not a watermark');
      setDots(new Set(data));
    } catch {
      showError('Import Error', 'This is not a valid watermark file.', 1200);
    }
  };

  const save = (next: Set<string>) => {
    session.watermarkDots = [...next];
    session.watermark = encodeDots(next);
  };

  return (
    <DialogShell
      isWide
      title={
        <>
          Embed <span className="font-[ndot]">YOUR</span> Custom Watermark
        </>
      }
      description={
        <>
          You put in the efforts, you should get to sign it<span className="font-[ndot]">!!</span>
          <br />
          [This can be seen in official composer's audio preview screen at the bottom]
        </>
      }
      actions={
        <Button
          className="text-xs sm:text-sm"
          onClick={() => {
            save(dots);
            showInfo('Watermark Applied', 'It will be added when you save the audio.', 950);
            onDone();
          }}
        >
          Apply
        </Button>
      }
    >
      <div
        className="grid gap-2 overflow-x-scroll px-2 pt-4 sm:gap-6"
        style={{ gridTemplateColumns: `repeat(${seconds}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: seconds }, (_, second) => (
          <div key={second} className="flex flex-col items-center gap-1">
            {kRows.map((row) => {
              const dot = `${second * 1000}-${row}`;
              return (
                <input
                  key={dot}
                  type="checkbox"
                  aria-label={`Second ${second}, row ${row + 1}`}
                  checked={dots.has(dot)}
                  onChange={() => toggle(dot)}
                  className="checkbox-round"
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={importDots} className="text-xs sm:text-sm">
          Import Watermark
        </Button>
        <Button
          variant="outline"
          className="text-xs sm:text-sm"
          onClick={() =>
            fileDownload(
              JSON.stringify([...dots], null, 2),
              `watermark_export_${getDateTime()}.json`
            )
          }
        >
          Export Watermark
        </Button>
        <Button
          variant="outline"
          className="text-xs text-red-600 hover:bg-red-50 hover:text-red-700 sm:text-sm"
          onClick={() => {
            setDots(new Set());
            save(new Set());
            showInfo('Watermark Cleared', 'Your custom watermark has been cleared.', 950);
          }}
        >
          Clear
        </Button>
      </div>
    </DialogShell>
  );
}
