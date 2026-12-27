import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';
import ffmpegService, { sanitizeFilename } from '@/lib/ffmpeg_service';
import AdvancedEditor from '@/np3/components/AdvancedEditor';
import ControlBar from '@/np3/components/ControlBar';
import CropDialog from '@/np3/components/CropDialog';
import DisplaySettingsPanel from '@/np3/components/DisplaySettingsPanel';
import EffectBrowser from '@/np3/components/EffectBrowser';
import EffectSettings from '@/np3/components/EffectSettings';
import FilePanel from '@/np3/components/FilePanel';
import GlyphDisplay from '@/np3/components/GlyphDisplay';
import Header from '@/np3/components/Header';
import HelpSection from '@/np3/components/HelpSection';
import TitleSection from '@/np3/components/TitleSection';
import TransitionPreview from '@/np3/components/TransitionPreview';
import { useJob } from '@/np3/hooks/useJob';
import { useMedia } from '@/np3/hooks/useMedia';
import { usePlayback } from '@/np3/hooks/usePlayback';
import { useShortcuts } from '@/np3/hooks/useShortcuts';
import { defaultDisplaySettings } from '@/np3/lib/display_settings';
import { exportFrames } from '@/np3/lib/export_frames';
import '@/np3/np3.css';

type OpenPanel = 'display-settings' | 'advanced-editor' | null;

/** Editor for the Phone (3), whose 25×25 matrix shows a video or an effect driven by audio. */
export default function NP3Page() {
  const job = useJob();
  const [settings, setSettings] = useState(defaultDisplaySettings('audio'));
  const [filename, setFilename] = useState('');
  const [openPanel, setOpenPanel] = useState<OpenPanel>(null);
  const closePanel = () => setOpenPanel(null);

  const mediaState = useMedia({
    ...job,
    onLoaded: ({ kind }, sourceFile) => {
      setSettings(defaultDisplaySettings(kind));
      setFilename(sanitizeFilename(sourceFile.name.replace(/\.[^.]+$/, '')));
    }
  });
  const { media, effect, params, videoToCrop } = mediaState;
  const playback = usePlayback(media?.audioFile, media?.frames.length ?? 0);
  const frame = media?.frames[playback.frameIndex];
  const defaults = defaultDisplaySettings(media?.kind ?? 'audio');

  useEffect(() => {
    ffmpegService.load().catch((error) => {
      console.error('Could not load FFmpeg:', error);
      toast.error('Failed to load video processing service');
    });
  }, []);

  /** Runs `action` only if a file is open and nothing is being processed. */
  const whenReady = (action: () => void) => () => {
    if (!media) toast.info('Upload a video or audio file first');
    else if (!job.progress) action();
  };

  const close = () => {
    mediaState.close();
    closePanel();
    toast.info('Video/Audio closed. You can upload a new file.');
  };

  const save = whenReady(() => {
    if (!media) return;
    if (media.kind === 'audio' && !effect) {
      toast.error('Pick a light effect before saving');
      return;
    }
    void job.run(
      async ({ report, signal }) => {
        report(20, 'Saving file...');
        await exportFrames(media, settings, filename, signal);
        toast.success('Saved successfully as .ogg file!');
      },
      (error) => {
        console.error('Could not save:', error);
        toast.error(`Export failed: ${error instanceof Error ? error.message : 'unknown error'}`);
      }
    );
  });

  useShortcuts({
    togglePlay: whenReady(playback.toggle),
    step: (frames) => whenReady(() => playback.step(frames))(),
    stop: whenReady(playback.stop),
    save,
    openAdvancedEditor: whenReady(() => setOpenPanel('advanced-editor')),
    closeDialogs: () => {
      closePanel();
      mediaState.cancelCrop();
    }
  });

  return (
    <div className="np3 min-h-screen bg-black text-white">
      <Toaster visibleToasts={2} position="top-center" duration={3000} />
      <Header />
      <main className="container mx-auto px-4 py-6">
        <div className="max-w-[110rem] mx-auto">
          <TitleSection filename={media ? filename : undefined} onFilenameChange={setFilename} />
          {media && frame && (
            <div
              className={`grid gap-6 mb-8 ${media.kind === 'audio' ? 'xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_22rem] xl:h-[calc(100vh-22rem)] xl:min-h-140' : ''}`}
            >
              {media.kind === 'audio' && (
                <EffectBrowser
                  analysis={media.analysis}
                  selectedId={effect?.id}
                  paramsOf={mediaState.paramsOf}
                  text={mediaState.text}
                  coverFile={mediaState.coverFile ?? media.audioFile}
                  settings={settings}
                  currentFrame={playback.currentFrame}
                  onSelect={mediaState.selectEffect}
                />
              )}
              <GlyphDisplay
                frame={frame}
                frameIndex={playback.frameIndex}
                settings={settings}
                onOpenSettings={() => setOpenPanel('display-settings')}
              />
              {media.kind === 'audio' && (
                <EffectSettings
                  effect={effect}
                  params={params}
                  text={mediaState.text}
                  transitionPreview={
                    params && (
                      <TransitionPreview
                        params={params}
                        frameCount={playback.frameCount}
                        disabled={job.progress !== null}
                        onPlayFrom={playback.playFrom}
                      />
                    )
                  }
                  onSelect={mediaState.selectEffect}
                  onChange={mediaState.changeParams}
                  onChangeText={mediaState.changeText}
                  onChooseCover={mediaState.chooseCover}
                />
              )}
            </div>
          )}
          {media && (
            <ControlBar
              playback={playback}
              jobProgress={job.progress}
              durationMs={media.durationMs}
              onClose={close}
              onSave={save}
              onOpenAdvancedEditor={() => setOpenPanel('advanced-editor')}
            />
          )}
          <FilePanel media={media} progress={job.progress} onOpenFile={mediaState.openFile} />
        </div>
      </main>
      <HelpSection />

      <DisplaySettingsPanel
        open={openPanel === 'display-settings'}
        settings={settings}
        onChange={setSettings}
        defaults={defaults}
        onClose={closePanel}
      />
      {videoToCrop && (
        <CropDialog
          videoFile={videoToCrop}
          onApply={(crop) => mediaState.openVideo(videoToCrop, crop)}
          onCancel={mediaState.cancelCrop}
        />
      )}
      {frame && openPanel === 'advanced-editor' && (
        <AdvancedEditor
          frame={frame}
          settings={settings}
          defaults={defaults}
          playback={playback}
          onApply={(applied) => {
            setSettings(applied);
            closePanel();
            toast.success('Video settings applied successfully');
          }}
          onClose={closePanel}
        />
      )}
    </div>
  );
}
