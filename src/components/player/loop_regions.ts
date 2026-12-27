import type WaveSurfer from 'wavesurfer.js';
import RegionsPlugin, { type Region } from 'wavesurfer.js/dist/plugins/regions.esm.js';

const kLoopSeconds = 2;

/** Double-click the waveform to add a loop, click a loop to play it, double-click to remove it. */
export function addLoopRegions(player: WaveSurfer) {
  const regions = player.registerPlugin(RegionsPlugin.create());
  let active: Region | null = null;

  player.on('dblclick', (relativeX) => {
    const start = relativeX * player.getDuration();
    regions.addRegion({
      start,
      end: start + kLoopSeconds,
      content: `Loop ${regions.getRegions().length + 1}`,
      color: 'rgba(255,255,255,0.4)'
    });
  });
  player.on('interaction', () => {
    active = null;
  });

  regions.on('region-in', (region) => {
    active = region;
  });
  regions.on('region-out', (region) => {
    if (active === region) region.play();
  });
  regions.on('region-clicked', (region, e) => {
    e.stopPropagation();
    active = region;
    region.setOptions({ color: 'rgba(255,255,255,0.6)' });
    region.play();
  });
  regions.on('region-double-clicked', (region, e) => {
    e.stopPropagation();
    active = null;
    region.remove();
  });
}
