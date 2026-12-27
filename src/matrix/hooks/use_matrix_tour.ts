import { useState } from 'react';
import { hasSeen, saveSeen } from '@/components/tour/seen';
import type { TourStep } from '@/components/tour/steps';
import { withModifier } from '@/lib/keyboard';
import type { Panel } from '../components/matrix_transport';
import type { MatrixTab } from '../components/rail/matrix_rail';

const SEEN_KEY = 'hasSeenMatrixTour';

type Step = TourStep & { tab?: MatrixTab; panel?: Panel };

const STEPS: Step[] = [
  {
    face: '(^_^)/',
    title: 'A tiny screen? For me?',
    text: 'This phone has a whole matrix of lights on its back, so it gets its own editor. Six quick stops?'
  },
  {
    target: 'song',
    tab: 'Create',
    face: 'd(-_-)b',
    title: 'Bring a banger',
    text: 'Drop a song or a video anywhere on the page. Until then, a little beat plays so you can try things out.'
  },
  {
    target: 'matrix-panel',
    panel: 'effects',
    face: '(o_O)',
    title: 'Pick a vibe',
    text: 'Eighty-three effects, all dancing to your song. Click one and it lands on the phone.',
    tips: [
      { what: 'Search', does: 'Try beat, ring or retro' },
      { what: 'Shuffle', does: "Can't decide? Let it pick" },
      { what: 'Live previews', does: 'They all follow the song as it plays' }
    ]
  },
  {
    target: 'panel',
    tab: 'Create',
    face: '(._.)',
    title: 'Knobs for nerds',
    text: 'Every effect has its own settings.',
    tips: [
      { what: 'Follow', does: 'The sound to react to: beat, bass, treble…' },
      { what: 'Sensitivity', does: 'Low: big hits only. High: everything' },
      { what: 'In and out', does: 'A fancy entrance and exit' },
      { what: withModifier('Z'), does: 'Undo. We all need it' }
    ]
  },
  {
    target: 'matrix',
    panel: 'frames',
    face: '(>_<)',
    title: 'Now draw on it',
    text: 'Yes, right on the matrix. Your drawing goes over the effect, for as long as the frame lasts.',
    tips: [
      { what: 'Drag', does: 'Draw. The right button erases' },
      { what: 'Mirror', does: 'Draws both halves at once' },
      { what: 'Scan', does: 'Turns the effect into pixels you can edit' }
    ]
  },
  {
    target: 'matrix-panel',
    panel: 'frames',
    face: '[o_o]',
    title: 'Frame by frame',
    text: 'Pick a frame, draw, press the right arrow, draw again. Congrats, you are an animator.',
    tips: [
      { what: 'fps', does: 'How long each drawing lasts' },
      { what: 'Shift + click', does: 'Select many frames' },
      { what: withModifier('D'), does: 'Repeat a drawing on the next frame' }
    ]
  },
  {
    target: 'export',
    tab: 'Help',
    face: '\\(^o^)/',
    title: 'Ship it!',
    text: 'Export, then import the file in the Nothing Composer app on your phone. The Help tab has the rest, and Settings can replay this tour.'
  }
];

/** Opens by itself on the first visit. */
export function useMatrixTour() {
  const [index, setIndex] = useState<number | null>(() => (hasSeen(SEEN_KEY) ? null : 0));
  return {
    index,
    steps: STEPS,
    step: index === null ? undefined : STEPS[index],
    start: () => setIndex(0),
    goTo: setIndex,
    close: () => {
      setIndex(null);
      saveSeen(SEEN_KEY);
    }
  };
}
