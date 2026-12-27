import type { ReactNode } from 'react';
import {
  type HelpCard,
  PERFORMANCE_TIPS,
  SHORTCUTS,
  STEPS,
  TIPS,
  TROUBLESHOOTING
} from './help_content';

export default function HelpSection() {
  return (
    <div className="container mx-auto px-4 py-8 -mt-6">
      <div className="max-w-4xl mx-auto bg-white/5 border border-white/10 rounded-lg p-6 space-y-6">
        <h3 className="text-xl font-semibold text-white font-[ndot] tracking-wider uppercase text-center">
          How to Use
        </h3>

        <Section title="Getting Started">
          <ol className="space-y-3 text-sm text-white/80 md:w-[calc(50%-0.75rem)]">
            {STEPS.map((step, index) => (
              <li key={step} className="flex items-start space-x-2">
                <span className="bg-white/20 text-white text-xs px-2 py-1 rounded-full font-mono">
                  {index + 1}
                </span>
                <p>{step}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section title="Keyboard Shortcuts">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-white/80">
            {SHORTCUTS.map(({ keys, action, note }) => (
              <div key={keys} className="bg-white/5 border border-white/10 rounded-lg p-3">
                <div className="font-mono text-xs bg-white/20 text-white px-2 py-1 rounded mb-2">
                  {keys}
                </div>
                <p className="text-xs">{action}</p>
                {note && <p className="text-xs text-white/50 mt-1">{note}</p>}
              </div>
            ))}
          </div>
        </Section>

        <Section title="Tips & Tricks">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            <Card {...PERFORMANCE_TIPS} />
            <div className="space-y-3">
              {TIPS.map((card) => (
                <Card key={card.title} {...card} />
              ))}
            </div>
          </div>
        </Section>

        <Section title="Troubleshooting">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {TROUBLESHOOTING.map((card) => (
              <Card key={card.title} {...card} />
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-4">
      <h4 className="text-lg font-medium text-white font-[ndot] tracking-wide">{title}</h4>
      {children}
    </div>
  );
}

function Card({ title, items }: HelpCard) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-lg p-3 text-sm text-white/80">
      <h5 className="font-medium text-white mb-2">{title}</h5>
      <ul className="space-y-1 text-xs">
        {items.map((item, index) => (
          <li key={index}>• {item}</li>
        ))}
      </ul>
    </div>
  );
}
