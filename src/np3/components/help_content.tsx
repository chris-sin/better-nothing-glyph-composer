import type { ReactNode } from 'react';

export const STEPS = [
  'Upload a video or audio file using the "Upload Video/Audio" button',
  'For video files: Crop your video to a circle using the crop dialog',
  'For audio files: Pick a light effect, or search for one',
  'Wait for processing to complete - your video/audio will be converted to 60Hz frames',
  'Use the playback controls to navigate through your video/audio',
  'For audio: Fine-tune the effect in the panel next to the display'
];

export const SHORTCUTS: { keys: string; action: string; note?: string }[] = [
  { keys: 'Space', action: 'Play/Pause' },
  { keys: '← →', action: 'Previous/Next Frame' },
  {
    keys: 'Ctrl/Cmd + Shift + S',
    action: 'Reset to Beginning',
    note: '(Changed from Shift+R to avoid browser conflict)'
  },
  { keys: 'Escape', action: 'Close Dialogs' },
  { keys: 'Ctrl/Cmd + S', action: 'Save Video' },
  { keys: 'Ctrl/Cmd + E', action: 'Open Advanced Editor' }
];

export interface HelpCard {
  title: string;
  items: ReactNode[];
}

const term = (name: string, text: string) => (
  <>
    <strong>{name}:</strong> {text}
  </>
);

export const PERFORMANCE_TIPS: HelpCard = {
  title: 'Performance Tips',
  items: [
    'Use shorter videos/audio for faster processing',
    'Lower resolution videos process faster',
    'Audio files process quickly (no video data)',
    'Advanced settings are applied in real-time'
  ]
};

export const TIPS: HelpCard[] = [
  {
    title: 'Best Practices',
    items: [
      'Start with simple shapes and patterns',
      'Use frame-by-frame navigation for precise editing',
      'Test your creation with different playback speeds',
      'Save frequently to avoid losing work'
    ]
  },
  {
    title: 'Phone (3) Specific',
    items: [
      '625 LED zones in 25x25 grid',
      'Only 489 pixels are visible (circular display)',
      '60Hz refresh rate for smooth animation'
    ]
  },
  {
    title: 'Light Effects',
    items: [
      term('Follow', 'Choose whether an effect reacts to the beat, bass, energy, mids or treble'),
      term('Sensitivity', 'Raise it if quiet parts stay dark'),
      term('Fade', 'How long the light lingers after a hit'),
      term('Contrast', 'High by default, so that only the moving shapes light up'),
      term('In and out', 'How the light comes on at the start and goes off at the end'),
      term('Live previews', 'Turn them off if your computer is slow'),
      term('Album art', 'Shows the cover inside the song file, or a picture you choose'),
      term('Text', 'Type your own words in the effect settings'),
      'Flashes are limited to three per second for safety'
    ]
  }
];

export const TROUBLESHOOTING: HelpCard[] = [
  {
    title: 'Common Issues',
    items: [
      term('Lag during playback', 'Try reducing video resolution'),
      term(
        'Light effect not working',
        'Ensure audio file is properly loaded and try switching effects'
      ),
      term('Nothing lights up', 'Lower the threshold in the dot matrix settings')
    ]
  },
  {
    title: 'Performance',
    items: [
      term('Slow processing', 'Use shorter videos/audio files'),
      term('Light effect lag', 'Try shorter audio files for faster analysis'),
      term('Memory issues', 'Close other browser tabs'),
      term('Export fails', 'Check FFmpeg service is loaded'),
      term('Preview lag', 'Reduce zoom level')
    ]
  }
];
