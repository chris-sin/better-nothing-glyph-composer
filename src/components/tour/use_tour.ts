import { create } from 'zustand';
import type { Song } from '@/hooks/use_audio_project';
import { getLongLights } from '@/lib/rows';
import { type AppStore, countBlocks, resetProject, useAppStore } from '@/store';
import { startDemo, stopDemo } from './demo';
import { kTourSteps, type TourStep } from './steps';

const kSeenKey = 'hasSeenTour';

/** Browsers can block storage. Then the tour just shows again next time. */
function readSeen(): boolean {
  try {
    return localStorage.getItem(kSeenKey) === 'true';
  } catch {
    return false;
  }
}

function saveSeen() {
  try {
    localStorage.setItem(kSeenKey, 'true');
  } catch {
    // Nothing to do.
  }
}

type Before = Pick<AppStore, 'phoneModel' | 'settings' | 'zoom' | 'collapsedLights'>;

type Tour = {
  /** Null while the tour is closed. */
  step: number | null;
  steps: TourStep[];
  /** Shown instead of a song of their own, if there is none. */
  demo: Song | null;
  /** How the editor looked, to put it back. */
  before: Before | null;
  start: () => void;
  goTo: (step: number) => void;
  /** Skipped or finished: either way it doesn't open by itself again. */
  close: () => void;
};

export const useTour = create<Tour>((set, get) => ({
  step: null,
  steps: kTourSteps,
  demo: null,
  before: null,

  start: () => {
    if (get().step !== null) return;
    const { phoneModel, settings, zoom, collapsedLights, items, audioDuration } =
      useAppStore.getState();
    // Someone's own work stays where it is: then the tour shows that.
    const demo = audioDuration === 0 && countBlocks(items) === 0 ? startDemo() : null;
    const hasLongLights = getLongLights(useAppStore.getState().phoneModel).length > 0;
    set({
      step: 0,
      steps: kTourSteps.filter((step) => hasLongLights || !step.collapsesLight),
      demo,
      before: { phoneModel, settings, zoom, collapsedLights }
    });
  },

  goTo: (step) => {
    const { steps, before } = get();
    if (!before) return;
    const { collapsesLight, floatsPhone } = steps[step];
    const { phoneModel, updateSettings } = useAppStore.getState();
    updateSettings({ isPhoneFloating: floatsPhone ?? before.settings.isPhoneFloating });
    useAppStore.setState({
      collapsedLights: collapsesLight
        ? getLongLights(phoneModel).slice(0, 1)
        : get().demo
          ? []
          : before.collapsedLights
    });
    set({ step });
  },

  close: () => {
    const { demo, before } = get();
    if (!before) return;
    if (demo) {
      stopDemo(demo);
      resetProject(before.phoneModel);
    }
    const { settings, zoom, collapsedLights } = before;
    useAppStore.setState({ settings, zoom, collapsedLights });
    saveSeen();
    set({ step: null, demo: null, before: null });
  }
}));

/** Opens the tour by itself for those who are here for the first time. */
export const startFirstTour = () => {
  if (!readSeen()) useTour.getState().start();
};

/** What the tour is showing now, if it is open. */
export const useTourStep = (): TourStep | undefined =>
  useTour(({ step, steps }) => (step === null ? undefined : steps[step]));
