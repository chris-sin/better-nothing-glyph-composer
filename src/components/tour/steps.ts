import { withModifier } from '@/lib/keyboard';

type Tip = {
  what: string;
  does: string;
  /** Leaves it out where the screen is too small for the thing itself. */
  isLargeOnly?: boolean;
};

export type TourStep = {
  /** The element to circle, by its `data-tour`. Without one, the card is in the middle. */
  target?: string;
  /** Opened in the side panel during this step. */
  tab?: 'Create' | 'Auto' | 'Settings' | 'Help';
  /** Lets the demo play, without sound. */
  isPlaying?: boolean;
  /** Shows the first long light as one row. Left out for phones without long lights. */
  collapsesLight?: boolean;
  floatsPhone?: boolean;
  face: string;
  title: string;
  text: string;
  /** Said first, if the tour shows the demo instead of someone's own song. */
  demoText?: string;
  tips?: Tip[];
};

export const kTourSteps: TourStep[] = [
  {
    face: '(^_^)/',
    title: 'Oh hey, welcome!',
    text: 'This is where songs become light shows for your Nothing Phone. Want a quick look around? Ten stops, no homework.'
  },
  {
    target: 'song',
    tab: 'Create',
    face: 'd(-_-)b',
    title: 'Bring a banger',
    text: 'Drop a song anywhere on the page, then trim it to the good part. It never leaves your browser.'
  },
  {
    target: 'lights',
    isPlaying: true,
    face: '(>_<)',
    title: 'Poke the lights',
    demoText: "Phone (2) is our stunt double for this tour. You'll pick your own at the top.",
    text: 'Tap a light to add a block at the playhead. Press play and it glows just like the real thing.'
  },
  {
    target: 'timeline',
    isPlaying: true,
    face: '[o_o]',
    title: 'Now get picky',
    text: 'Every row is a light, every block is when it glows. The waveform on top moves the playhead.',
    tips: [
      { what: 'Double-click', does: 'Add a block' },
      { what: 'Drag', does: 'Move it, or pull an end to stretch it' },
      { what: 'Right-click', does: 'Effects, copy, split and friends' },
      { what: 'Select', does: 'Set its brightness in the Create tab' }
    ]
  },
  {
    target: 'long-light',
    collapsesLight: true,
    face: '(@_@)',
    title: 'So. Many. Rows.',
    text: 'Long lights have lots of segments. The little arrow folds them into one row, and what you do there goes to all of them. Dashed block? Its segments differ. Click again to unfold, nothing gets lost.'
  },
  {
    target: 'tools',
    face: '(-_^)',
    title: 'Look, no mouse',
    text: 'Most of this bar has a shortcut. Hover a button to see it.',
    tips: [
      { what: ['C', 'X', 'V'].map(withModifier).join(' '), does: 'Copy, cut, paste' },
      { what: withModifier('Z'), does: 'Undo. We all need it' },
      { what: withModifier('D'), does: 'Duplicate' },
      { what: 'Space', does: 'Play or pause' },
      { what: 'S', does: 'Split at the playhead' },
      { what: '1 to 9', does: 'Hold while it plays, to jam along' }
    ]
  },
  {
    target: 'auto-style',
    tab: 'Auto',
    face: '(~_~)zZ',
    title: 'Feeling lazy? Same',
    text: "Auto listens to your song and makes the show for you. Take the credit, we won't tell.",
    tips: [
      { what: 'Rhythm', does: 'A block per drum hit, easy to edit' },
      { what: 'The others', does: 'Draw the light frame by frame' },
      { what: 'Lights', does: 'Only these change, the rest stays' },
      { what: 'Only a part', does: 'Fill just the chorus, say' }
    ]
  },
  {
    target: 'auto-tuning',
    tab: 'Auto',
    face: '(o_O)',
    title: 'Teach it some taste',
    text: "Make a show, then run it again with other lights and another sound. Bass on the ring, treble on the rest: chef's kiss.",
    tips: [
      { what: 'Follow', does: 'The sound to react to: beat, bass, treble…' },
      { what: 'Sensitivity', does: 'Low: big hits only. High: everything' },
      { what: 'Use', does: 'Every hit, or skip some to calm it down' },
      { what: 'Line up with', does: 'Snap the hits to the beat' },
      { what: 'Lights', does: 'All together, in turn, or random' }
    ]
  },
  {
    target: 'phone-window',
    floatsPhone: true,
    isPlaying: true,
    face: '<(^_^<)',
    title: 'Make some room',
    text: 'Too crowded? Move the furniture.',
    tips: [
      { what: 'Float', does: 'Phone in its own window. Drag its corner to resize' },
      { what: 'Dock', does: 'Puts it back' },
      { what: 'Grey handle', does: 'Drag it to share the height', isLargeOnly: true },
      { what: 'Panel icon', does: 'Folds the side panel away' }
    ]
  },
  {
    target: 'panel',
    tab: 'Settings',
    face: '(._.)',
    title: 'Knobs for nerds',
    text: 'All good as they are. But if you like knobs:',
    tips: [
      { what: 'Snap', does: 'Blocks click onto the beat. Hold Alt to skip it' },
      { what: 'Tempo', does: 'Found for you. Fix it if the lines look off' },
      { what: 'Row height', does: 'Smaller rows, more on screen' },
      { what: 'Keep selection', does: 'Select many blocks without Shift' },
      { what: 'Playback speed', does: 'Slow it down to catch every beat. The export stays 1×' }
    ]
  },
  {
    target: 'export',
    tab: 'Help',
    face: '\\(^o^)/',
    title: 'Ship it!',
    text: "Export, then import the file in the Nothing Composer app on your phone. Stuck? The Help tab has every trick, and Settings can replay this tour. Oh, and psst: there's an Easter egg around here. Our name likes a double-click..."
  }
];
