import { HelpFooter, HelpTable } from '@/components/rail/help_parts';
import { NumberedList } from '@/components/rail/install_steps';
import { Section } from '@/components/rail/section';

const STEPS = [
  'Drop a song or a video anywhere on the page, then choose the part to use.',
  'Pick a light effect. The previews already play your song.',
  'Make it yours in the Create tab, or draw single frames by hand.',
  'Export the .ogg and import it on your phone.'
];

const TIPS = [
  'Follow decides what an effect reacts to: the beat, bass, energy, mids or treble. Raise Sensitivity if quiet parts stay dark.',
  'Look, and In and out, stay the same when you pick another effect. Everything else is remembered for each effect.',
  'Drawings lie over the effect. Turn on “Drawings on black” in Settings to see only them.',
  'A video that is mostly dark or mostly lit needs another Threshold, in the Create tab.',
  'A ringtone made for this phone brings its light along. Open it to draw on top.',
  'Effects never flash more than three times per second, for safety. Your own drawings can, so be careful.'
];

const DRAWING = [
  ['Click or drag on the matrix', 'Draw'],
  ['Right mouse button', 'Erase'],
  ['Click a frame', 'Go there'],
  ['Shift + click a frame', 'Select all frames up to it'],
  ['fps', 'How long each drawing lasts']
];

const SHORTCUTS = [
  ['Space', 'Play or pause'],
  ['← →', 'Previous or next frame'],
  ['Home and End', 'Start and end'],
  ['L', 'Loop'],
  ['Ctrl/⌘ + Z', 'Undo'],
  ['Ctrl/⌘ + Shift + Z', 'Redo'],
  ['Ctrl/⌘ + S', 'Export'],
  ['B, E, G, M', 'Pen, eraser, fill, mirror'],
  ['Ctrl/⌘ + C, X, V', 'Copy, cut, paste drawings'],
  ['Ctrl/⌘ + D', 'Repeat on the next frame'],
  ['Delete', 'Delete the drawing']
];

export const MatrixHelp = () => (
  <>
    <Section title="How it works">
      <NumberedList steps={STEPS} />
    </Section>
    <Section title="Get more out of it">
      <NumberedList steps={TIPS} />
    </Section>
    <Section title="Drawing">
      <HelpTable rows={DRAWING} />
    </Section>
    <Section title="Shortcuts">
      <HelpTable rows={SHORTCUTS} />
    </Section>
    <HelpFooter />
  </>
);
