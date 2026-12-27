import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { pickFile } from '@/lib/files';
import type { Effect } from '../../effects/effect';
import type { MatrixEditor } from '../../hooks/use_matrix_editor';

const MAX_TEXT_LENGTH = 80;

type Props = { editor: MatrixEditor; shows: NonNullable<Effect['shows']> };

/** The words or the picture that an effect shows. */
export function EffectContent({ editor: { show, history }, shows }: Props) {
  if (shows === 'text') {
    return (
      <Input
        aria-label="Text to show"
        placeholder="Your words"
        maxLength={MAX_TEXT_LENGTH}
        value={show.text}
        onChange={({ target }) => history.commit({ text: target.value }, 'Change text', 'text')}
      />
    );
  }
  const choose = async () => {
    const cover = await pickFile('image/*');
    if (cover) history.commit({ cover }, 'Choose picture');
  };
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="min-w-0 truncate text-[13px] text-muted-foreground">
        {show.cover?.name ?? 'Shows the cover of the song'}
      </span>
      <div className="flex shrink-0 gap-2">
        {show.cover && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => history.commit({ cover: null }, 'Remove picture')}
          >
            Use the cover
          </Button>
        )}
        <Button variant="outline" size="sm" onClick={choose}>
          Choose a picture
        </Button>
      </div>
    </div>
  );
}
