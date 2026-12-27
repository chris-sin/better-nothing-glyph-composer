import { useEffect } from 'react';
import { TourOverlay } from './tour_overlay';
import { startFirstTour, useTour } from './use_tour';

/** The tour of the timeline editor. Opens on the first visit. */
export function Tour() {
  const { step, steps, demo, goTo, close } = useTour();
  useEffect(startFirstTour, []);
  return step === null ? null : (
    <TourOverlay {...{ step, steps, goTo, close }} isDemo={demo !== null} />
  );
}
