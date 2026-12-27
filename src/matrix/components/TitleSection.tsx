import { Input } from '@/components/ui/input';
import { sanitizeFilename } from '@/lib/ffmpeg_service';

interface TitleSectionProps {
  /** Undefined hides the input, because there is nothing to save yet. */
  filename?: string;
  onFilenameChange: (filename: string) => void;
}

export default function TitleSection({ filename, onFilenameChange }: TitleSectionProps) {
  const isEditing = filename !== undefined;
  return (
    <div
      className={`mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 ${isEditing ? 'justify-between' : 'justify-center py-4'}`}
    >
      <h2 className="font-[ndot] text-xl font-bold tracking-wider uppercase sm:text-2xl">
        Video/Audio to Glyph Matrix
      </h2>
      {isEditing && (
        <div className="flex items-center gap-2 text-sm text-label">
          <label htmlFor="output-filename" className="whitespace-nowrap">
            Output Filename
          </label>
          <Input
            id="output-filename"
            value={filename}
            onChange={(event) => onFilenameChange(sanitizeFilename(event.target.value))}
            placeholder="glyph_tone"
            className="rounded-2xl border-white/20 bg-transparent text-white placeholder:text-label sm:w-72"
          />
          .ogg
        </div>
      )}
    </div>
  );
}
