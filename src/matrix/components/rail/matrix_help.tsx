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
  'Drawings lie over the effect. Switch off “Effect behind” above the matrix to have them on black.',
  'A video that is mostly dark or mostly lit needs another Threshold, in the Create tab.',
  'A ringtone made for this phone brings its light along. Open it to draw on top.',
  'Effects never flash more than three times per second, for safety. Your own drawings can, so be careful.'
];

const DRAWING = [
  ['Drag on the matrix', 'Use the tool'],
  ['Right mouse button', 'Erase, with any tool'],
  ['Mirror', 'Draws on both sides of the dashed line, or in all four quarters with both on'],
  ['Previous drawing', 'Shows the frame before in red, to see where to go on from. Not exported'],
  ['Effect behind', 'Keeps the effect around your drawings, or makes it black'],
  ['Trace effect', 'Turns the effect of this frame into a drawing to change'],
  ['Repeat', 'Copies the drawing to the next frame, to change it a little'],
  ['Click a frame', 'Go there'],
  ['Shift + click a frame', 'Select all frames up to it'],
  ['Drawings per second', 'Fewer means each one stays longer']
];

const SHORTCUTS = [
  ['Space', 'Play or pause'],
  ['← →', 'Previous or next frame'],
  ['Home and End', 'Start and end'],
  ['L', 'Loop'],
  ['Ctrl/⌘ + Z', 'Undo'],
  ['Ctrl/⌘ + Shift + Z', 'Redo'],
  ['Ctrl/⌘ + S', 'Export'],
  ['B, E, G', 'Pen, eraser, fill'],
  ['N, R, O', 'Line, rectangle, circle'],
  ['V', 'Move the drawing'],
  ['M and Shift + M', 'Mirror left–right and top–bottom'],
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
