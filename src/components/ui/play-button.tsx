import { Pause, Play } from 'lucide-react';

type Props = {
  label: string;
  isPlaying: boolean;
  isDisabled: boolean;
  onClick: () => void;
};

export function PlayButton({ label, isPlaying, isDisabled, onClick }: Props) {
  const Icon = isPlaying ? Pause : Play;
  return (
    <button
      type="button"
      title="Play / Pause"
      aria-label={label}
      disabled={isDisabled}
      onClick={onClick}
      className="inline-flex size-10.5 shrink-0 items-center justify-center rounded-full bg-foreground text-background outline-none transition hover:bg-white focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-95 disabled:opacity-35"
    >
      <Icon className="size-4.5 fill-current" />
    </button>
  );
}
