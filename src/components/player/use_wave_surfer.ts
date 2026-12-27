import { type RefObject, useEffect, useState } from 'react';
import WaveSurfer from 'wavesurfer.js';
import Hover from 'wavesurfer.js/dist/plugins/hover.esm.js';
import TimelinePlugin from 'wavesurfer.js/dist/plugins/timeline.esm.js';
import { clamp } from '@/lib/math';
import { session } from '@/lib/session';
import { setAudioDuration, useAppStore } from '@/store';
import { addLoopRegions } from './loop_regions';

const createPlayer = (container: HTMLElement, url: string) =>
  WaveSurfer.create({
    container,
    url,
    height: 52,
    waveColor: '#5c5c68',
    progressColor: '#f3f3f5',
    cursorColor: 'transparent',
    barWidth: 2,
    dragToSeek: true,
    plugins: [
      Hover.create({
        lineColor: '#d71921',
        lineWidth: 1,
        labelBackground: '#18181d',
        labelColor: '#f3f3f5',
        labelSize: '11px'
      }),
      TimelinePlugin.create({
        height: 20,
        insertPosition: 'beforebegin',
        timeInterval: 0.2,
        primaryLabelInterval: 5,
        secondaryLabelInterval: 1,
        secondaryLabelOpacity: 0.7,
        style: { fontSize: '10px', color: '#8e8e9a' }
      })
    ]
  });

type Options = {
  containerRef: RefObject<HTMLElement | null>;
  /** Undefined while no song is open. */
  url: string | undefined;
  onPositionChange: () => void;
  onError: () => void;
};

/** Creates the audio player and keeps the store in step with it. Returns it once it is ready. */
export function useWaveSurfer({ containerRef, url, onPositionChange, onError }: Options) {
  const [player, setPlayer] = useState<WaveSurfer | null>(null);
  const audioSpeed = useAppStore((state) => state.settings.audioSpeed);

  useEffect(() => {
    if (!url) return;
    const instance = createPlayer(containerRef.current!, url);
    addLoopRegions(instance);

    instance.on('play', () => useAppStore.setState({ isPlaying: true }));
    instance.on('pause', () => useAppStore.setState({ isPlaying: false }));
    instance.on('timeupdate', (seconds) => {
      session.audioPosition = seconds * 1000;
      onPositionChange();
    });
    instance.on('ready', (seconds) => {
      session.audioUrl = url;
      session.audioPosition = 0;
      session.seek = (milis) => instance.setTime(clamp(milis / 1000, 0, seconds));
      setAudioDuration(seconds * 1000);
      setPlayer(instance);
    });
    instance.on('error', (error) => {
      console.error('Could not load the audio:', error);
      onError();
    });

    return () => {
      instance.destroy();
      session.seek = () => {};
      setPlayer(null);
      useAppStore.setState({ isPlaying: false });
    };
    // The callbacks only use refs and the store, so a new player is needed for new audio only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  useEffect(() => {
    player?.setPlaybackRate(audioSpeed, true);
  }, [player, audioSpeed]);

  return player;
}
