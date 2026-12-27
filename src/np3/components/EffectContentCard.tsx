import { Input } from '@/components/ui/input';
import type { Effect } from '../effects/effect';
import SettingsCard from './SettingsCard';

const MAX_TEXT_LENGTH = 80;

interface EffectContentCardProps {
  shows: NonNullable<Effect['shows']>;
  text: string;
  onChangeText: (text: string) => void;
  onChooseCover: (picture: File) => void;
}

/** The words or the picture that an effect shows. */
export default function EffectContentCard({
  shows,
  text,
  onChangeText,
  onChooseCover
}: EffectContentCardProps) {
  if (shows === 'text') {
    return (
      <SettingsCard title="Text" note={`${text.length} / ${MAX_TEXT_LENGTH}`}>
        <Input
          aria-label="Text to show"
          className="rounded-2xl border-white/20 bg-transparent"
          maxLength={MAX_TEXT_LENGTH}
          value={text}
          onChange={({ target }) => onChangeText(target.value)}
        />
      </SettingsCard>
    );
  }
  return (
    <SettingsCard title="Picture">
      <label className="flex flex-col gap-3 text-sm">
        Shows the cover of the song file. Choose a picture to show that instead:
        <input
          type="file"
          accept="image/*"
          className="text-xs text-label file:mr-3 file:rounded-full file:border file:border-white/20 file:bg-transparent file:px-3 file:py-1.5 file:text-white"
          onChange={({ target }) => target.files?.[0] && onChooseCover(target.files[0])}
        />
      </label>
    </SettingsCard>
  );
}
