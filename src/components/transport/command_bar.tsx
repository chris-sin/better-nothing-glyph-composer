import type { LucideIcon } from 'lucide-react';
import { IconButton } from '@/components/ui/icon-button';

export type Command = {
  label: string;
  Icon: LucideIcon;
  shortcut?: string;
  /** Added to the tooltip. */
  detail?: string;
  isEnabled: boolean;
  /** Only for buttons that stay on or off. */
  isOn?: boolean;
  onClick: () => void;
};

/** Groups of icon buttons, with the shortcut in their tooltips. */
export const CommandBar = ({ groups }: { groups: Command[][] }) =>
  groups.map((commands, i) => (
    <div key={i} className="flex gap-0.5">
      {commands.map(({ label, Icon, shortcut, detail, isEnabled, isOn, onClick }) => (
        <IconButton
          key={label}
          label={label}
          title={`${label}${detail ? `: ${detail}` : ''}${shortcut ? ` (${shortcut})` : ''}`}
          Icon={Icon}
          aria-pressed={isOn}
          disabled={!isEnabled}
          onClick={onClick}
        />
      ))}
    </div>
  ));
