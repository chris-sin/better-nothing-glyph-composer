import { StageFrame } from '@/components/stage/stage_frame';
import { kMatrixDrawings } from '@/components/phone/drawings';
import { PhoneBack } from '@/components/phone/hardware';
import { cn } from '@/lib/utils';
import { getDevice } from '@/lib/devices';
import { useAppStore } from '@/store';
import type { DrawTools } from '../../hooks/use_draw_tools';
import type { MatrixEditor } from '../../hooks/use_matrix_editor';
import { useCurrentCell } from '../../hooks/use_playback';
import { TOOLS } from '../frames/tools';
import { DrawingSurface } from './drawing_surface';
import { LiveMatrix } from './live_matrix';
import { ViewToggles } from './view_toggles';

const VIEW = { x: 5, y: 10, width: 330, height: 680 };
const percent = (value: number, of: number) => `${(value / of) * 100}%`;

/** The whole phone, with the light in its real place. */
function MatrixPhone({ editor }: { editor: MatrixEditor }) {
  const { matrix, ...back } = kMatrixDrawings[editor.phone];
  const { cx, cy, size } = matrix;
  return (
    <div className="relative h-full max-h-100 shrink-0 max-md:hidden lg:justify-self-start">
      <svg
        viewBox={Object.values(VIEW).join(' ')}
        className="h-full w-auto select-none drop-shadow-2xl"
        role="img"
        aria-label="Back of the phone with its light"
        fill="none"
      >
        <PhoneBack {...back} />
      </svg>
      <div
        className="absolute"
        style={{
          left: percent(cx - size / 2 - VIEW.x, VIEW.width),
          top: percent(cy - size / 2 - VIEW.y, VIEW.height),
          width: percent(size, VIEW.width)
        }}
      >
        <LiveMatrix editor={editor} className="block" />
      </div>
    </div>
  );
}

const FrameNumber = ({ editor: { playback } }: { editor: MatrixEditor }) => (
  <span data-testid="frame-number">frame {useCurrentCell(playback, 1) + 1}</span>
);

/** `tools` are only there while drawing. */
type Props = { editor: MatrixEditor; tools: DrawTools | null };

export function MatrixStage({ editor, tools }: Props) {
  const { phone, matrix, media, hasSong, canPlay, progress } = editor;
  const isFloating = useAppStore((state) => state.settings.isPhoneFloating);
  const { name, note } = getDevice(phone);

  return (
    <StageFrame
      title={(hasSong && media?.name) || 'Drop a song or video to start'}
      note={tools ? TOOLS.find(({ tool }) => tool === tools.brush.tool)?.hint : note}
      facts={[
        name,
        `${matrix.size}×${matrix.size}`,
        progress ? (
          <span key="progress" role="status">
            {progress.label} {Math.round(progress.percent)}%
          </span>
        ) : canPlay ? (
          <FrameNumber key="frame" editor={editor} />
        ) : (
          'preview of the effect'
        )
      ]}
      controls={tools && <ViewToggles editor={editor} tools={tools} />}
      aspect={1}
    >
      {/* Large screens have the title left, the matrix in the middle and the phone right, or the
          view options while drawing. */}
      <div
        className={cn(
          'flex h-full items-center justify-center gap-6',
          !isFloating && 'lg:grid lg:grid-cols-[1fr_auto_1fr]'
        )}
      >
        <div
          data-tour="matrix"
          className={cn(
            'relative aspect-square h-full max-h-125 max-w-full rounded-full border bg-black p-[2.5%]',
            tools ? 'border-foreground/60' : 'border-line-strong',
            !isFloating && 'lg:col-start-2'
          )}
        >
          <div className="relative size-full">
            <LiveMatrix editor={editor} isDrawing={tools !== null} className="block h-full" />
            {tools && <DrawingSurface editor={editor} tools={tools} />}
          </div>
        </div>
        {!isFloating && !tools && <MatrixPhone editor={editor} />}
      </div>
    </StageFrame>
  );
}
