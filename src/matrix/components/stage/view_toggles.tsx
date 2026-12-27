import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store';
import type { DrawTools } from '../../hooks/use_draw_tools';
import type { MatrixEditor } from '../../hooks/use_matrix_editor';

/** What is seen behind a drawing. */
export function ViewToggles({ editor, tools }: { editor: MatrixEditor; tools: DrawTools }) {
  const { show, history } = editor;
  const { hidesEffect } = show;
  const isFloating = useAppStore((state) => state.settings.isPhoneFloating);
  const { showsPrevious, setShowsPrevious } = tools;

  return (
    <div
      data-tour="matrix-view"
      className={cn('flex flex-wrap gap-2', !isFloating && 'lg:flex-col lg:items-end')}
    >
      <Button
        variant="outline"
        size="sm"
        aria-pressed={showsPrevious}
        title="Shows the drawing of the frame before in red, to see where to go on from. Never exported."
        onClick={() => setShowsPrevious(!showsPrevious)}
      >
        <span className={showsPrevious ? 'text-signal' : 'text-muted-foreground'}>●</span>
        Previous drawing
      </Button>
      <Button
        variant="outline"
        size="sm"
        aria-pressed={!hidesEffect}
        title="Keeps the effect lit behind your drawings. Without it, frames with a drawing are black around it. This is exported too."
        onClick={() =>
          history.commit(
            { hidesEffect: !hidesEffect },
            hidesEffect ? 'Draw over the effect' : 'Draw on black'
          )
        }
      >
        <span className={hidesEffect ? 'text-muted-foreground' : 'text-foreground'}>●</span>
        Effect behind
      </Button>
    </div>
  );
}
