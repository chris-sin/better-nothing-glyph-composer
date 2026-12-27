const kSteps = [
  'Copy the .ogg file to your phone.',
  'Open the Glyph Composer app by Nothing.',
  'Open the library, top left. If it is missing, record any tune first.',
  'Tap the menu, top right, and choose Import.',
  'Find it at the top of the library and set it as your ringtone.'
];

export function NumberedList({ steps }: { steps: string[] }) {
  return (
    <ol className="flex flex-col gap-2.5 text-[13px] leading-snug text-muted-foreground">
      {steps.map((step, i) => (
        <li key={step} className="flex gap-3">
          <span className="font-mono text-foreground">{i + 1}</span>
          {step}
        </li>
      ))}
    </ol>
  );
}

export const InstallSteps = () => <NumberedList steps={kSteps} />;
