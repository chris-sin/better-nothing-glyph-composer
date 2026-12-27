import type { ReactNode } from 'react';

interface SettingsCardProps {
  title: string;
  note?: string;
  children: ReactNode;
}

export default function SettingsCard({ title, note, children }: SettingsCardProps) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h4 className="px-2 text-sm text-label">{title}</h4>
      <div className="flex flex-col gap-5 rounded-3xl bg-white/5 p-4">
        {children}
        {note && <p className="text-xs text-label">{note}</p>}
      </div>
    </section>
  );
}
