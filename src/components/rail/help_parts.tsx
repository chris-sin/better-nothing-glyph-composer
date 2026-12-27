import { ExternalLink } from 'lucide-react';
import { InstallSteps } from './install_steps';
import { Section } from './section';

export function HelpTable({ rows }: { rows: string[][] }) {
  return (
    <dl className="flex flex-col gap-1.5 text-[13px]">
      {rows.map(([keys, action]) => (
        <div key={keys} className="flex justify-between gap-4">
          <dt className="shrink-0">{keys}</dt>
          <dd className="text-right text-muted-foreground">{action}</dd>
        </div>
      ))}
    </dl>
  );
}

/** What is the same for every phone. */
export const HelpFooter = () => (
  <>
    <Section title="Put it on your phone">
      <InstallSteps />
      <p className="text-xs leading-relaxed text-muted-foreground">
        The lights never get brighter than the glyph brightness in the phone's own settings.
      </p>
    </Section>
    <Section title="Sign your work">
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        “Embed Custom Watermark” in the menu at the top draws dots that the official composer shows
        while your ringtone plays.
      </p>
    </Section>
    <Section title="Still stuck?">
      <a
        href="https://discord.gg/EmcnHqDxZt"
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 text-[13px] underline underline-offset-4"
      >
        Ask on Discord <ExternalLink className="size-3.5" />
      </a>
    </Section>
  </>
);
