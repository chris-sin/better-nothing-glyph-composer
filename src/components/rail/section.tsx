import type { ReactNode } from 'react';

type Props = { title: string; meta?: ReactNode; children: ReactNode; tourId?: string };

/** One block of the side panel. */
export function Section({ title, meta, children, tourId }: Props) {
  return (
    <section
      aria-label={title}
      data-tour={tourId}
      className="flex flex-col gap-2.5 border-b px-4.5 py-4 last:border-b-0"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[13px] font-semibold">{title}</h2>
        <span className="font-mono text-[11px] text-muted-foreground">{meta}</span>
      </div>
      {children}
    </section>
  );
}
