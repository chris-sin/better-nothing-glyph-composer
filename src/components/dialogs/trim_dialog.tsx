import { Repeat, Square } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { IconButton } from '@/components/ui/icon-button';
import { PlayButton } from '@/components/ui/play-button';
import { Segmented } from '@/components/ui/segmented';
import { useFrame } from '@/hooks/use_frame';
import { encodeWav } from '@/lib/audio';
import { formatTenths } from '@/lib/time';
import { type Range, takePart } from '@/lib/trim';
import { DialogShell } from './dialog_shell';
import { TrimWaveform } from './trim_waveform';
import { useSong } from './use_song';
import { useTrimPlayer } from './use_trim_player';

const kRingtoneLength = 30;

type Props = {
  file: File;
  onCancel: () => void;
  /** Receives the chosen part as a WAV file, and where it began in seconds. */
  onDone: (audio: Blob, start: number) => void;
};

export function TrimDialog({ file, onCancel, onDone }: Props) {
  const song = useSong(file, onCancel);
  const duration = song?.buffer.duration ?? 0;
  const [chosen, setChosen] = useState<Range | null>(null);
  const [isLooping, setIsLooping] = useState(false);
  const range = chosen ?? { start: 0, end: duration };
  const player = useTrimPlayer(file, range, isLooping);
  const playedFrom = useRef(0);
  const timeRef = useRef<HTMLSpanElement>(null);

  useFrame(() => {
    if (timeRef.current) timeRef.current.textContent = formatTenths(player.getTime());
  });

  const choose = (next: Range, isDone = true) => {
    setChosen(next);
    if (!isDone) return;
    // Play the part from its new start, but stay put if only the end moved past the playhead.
    const time = player.getTime();
    if (next.start !== playedFrom.current || time >= next.end) player.seek(next.start);
    playedFrom.current = next.start;
  };

  const length = range.end - range.start;
  const isWhole = length === duration;
  const isRingtone = Math.abs(length - kRingtoneLength) < 0.05;

  return (
    <Dialog open onOpenChange={onCancel}>
      <DialogShell
        title="Trim your song"
        description="Drag the ends to choose the part to use. About 30 seconds works best."
        actions={
          <Button
            disabled={!song}
            onClick={() =>
              song && onDone(encodeWav(song.buffer, range.start, range.end), range.start)
            }
          >
            Continue
          </Button>
        }
      >
        <audio {...player.audioProps} />
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex items-baseline justify-between gap-4">
            <span className="truncate text-sm font-medium">{file.name}</span>
            <span className="shrink-0 font-mono text-xs text-muted-foreground">
              {song ? `${length.toFixed(1)} s selected` : ''}
            </span>
          </div>
          {song ? (
            <TrimWaveform
              peaks={song.peaks}
              {...{ duration, range }}
              onChange={choose}
              getTime={player.getTime}
              onSeek={player.seek}
            />
          ) : (
            <div className="flex h-38.5 animate-pulse items-center justify-center rounded-2xl border bg-surface text-sm text-muted-foreground sm:h-42.5">
              Reading the song…
            </div>
          )}
          <div className="flex justify-between font-mono text-xs tabular-nums text-muted-foreground">
            <span>Start {formatTenths(range.start)}</span>
            <span>End {formatTenths(range.end)}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <PlayButton
              label={player.isPlaying ? 'Pause' : 'Play'}
              isPlaying={player.isPlaying}
              isDisabled={!song}
              onClick={player.toggle}
            />
            <IconButton
              title="Stop and go back to the start"
              label="Stop"
              Icon={Square}
              disabled={!song}
              onClick={player.stop}
            />
            <Button
              variant="outline"
              size="sm"
              aria-pressed={isLooping}
              title="Play the chosen part again and again"
              onClick={() => setIsLooping(!isLooping)}
            >
              <Repeat /> Loop
            </Button>
            <span ref={timeRef} className="font-mono text-[13px] tabular-nums" />
          </div>
          <Segmented
            label="Length"
            className="max-sm:w-full"
            value={isWhole ? 'whole' : isRingtone ? 'ringtone' : 'own'}
            isDisabled={!song}
            options={[
              {
                value: 'ringtone',
                label: '30 s',
                name: '30 seconds',
                isDisabled: duration <= kRingtoneLength
              },
              { value: 'whole', label: 'Whole song' }
            ]}
            onChange={(value) =>
              choose(
                value === 'whole'
                  ? { start: 0, end: duration }
                  : takePart(range.start, kRingtoneLength, duration)
              )
            }
          />
        </div>
      </DialogShell>
    </Dialog>
  );
}
