import { HelpFooter, HelpTable } from './help_parts';
import { NumberedList } from './install_steps';
import { Section } from './section';

const kSteps = [
  'Pick your phone, then drop a song anywhere on the page.',
  'Make a light show in the Auto tab, or tap the lights on the phone to add blocks yourself.',
  'Adjust the blocks on the timeline while the phone shows the result.',
  'Export the .ogg and import it on your phone.'
];

const kAuto = [
  'Rhythm adds normal blocks, on every drum or note. The other styles draw the light of every frame.',
  'Choose some lights and a sound, make the show, then do the same for other lights and sounds. Each time only the lights and the part you chose change.',
  'Click the arrow beside a long light, such as 4 and 10 on Phone (2), to edit it as one row. What you do there goes to all its segments. A dashed block means that the segments differ: double-click it to see them.',
  'With many rows, press Float: the phone moves into a small window and the timeline gets all the space.'
];

const kTimeline = [
  ['Double-click a row', 'Add a block there'],
  ['Drag a block', 'Move it, also to other rows'],
  ['Drag either end', 'Change its length'],
  ['Hold Alt while dragging', 'Move freely, without snapping'],
  ['Right-click', 'Effects and more'],
  ['Click or drag the waveform', 'Move the playhead'],
  ['Click an empty spot', 'Select nothing'],
  ['Drag over empty space', 'Select several blocks'],
  ['Click a row number', 'Select the whole row'],
  ['Ctrl/⌘ + scroll, or pinch', 'Zoom'],
  ['Double-click the waveform', 'Add a loop, or remove it']
];

const kShortcuts = [
  ['Space', 'Play or pause'],
  ['1 to 9', 'Add to the light with that number. While the song plays, hold for longer blocks.'],
  ['Shift + click', 'Add to the selection'],
  ['Arrow keys', 'Move the selection, or the playhead'],
  ['Shift + arrow keys', 'The same in bigger steps'],
  ['S', 'Split at the playhead'],
  ['Delete', 'Delete the selection'],
  ['Escape', 'Select nothing'],
  ['+ and −', 'Zoom'],
  ['Ctrl/⌘ + D', 'Duplicate'],
  ['Ctrl/⌘ + C, X, V', 'Copy, cut, paste'],
  ['Ctrl/⌘ + Z', 'Undo'],
  ['Ctrl/⌘ + Shift + Z', 'Redo'],
  ['Ctrl/⌘ + A', 'Select all'],
  ['Ctrl/⌘ + Alt + A', 'Select at the playhead']
];

export function HelpTab() {
  return (
    <>
      <Section title="How it works">
        <NumberedList steps={kSteps} />
      </Section>
      <Section title="Get more out of it">
        <NumberedList steps={kAuto} />
      </Section>
      <Section title="On the timeline">
        <HelpTable rows={kTimeline} />
      </Section>
      <Section title="Shortcuts">
        <HelpTable rows={kShortcuts} />
      </Section>
      <HelpFooter />
    </>
  );
}
