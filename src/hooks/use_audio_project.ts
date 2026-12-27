import { useState } from 'react';
import { decodeAudio } from '@/lib/audio';
import { detectBeatGrid } from '@/lib/audio_detection/beat_grid';
import { fitToAudio } from '@/lib/blocks';
import { confirm } from '@/lib/confirm';
import { generateCSV, validateCSV } from '@/lib/csv';
import { pickFile } from '@/lib/files';
import { encodeGlyphData, restoreGlyphs } from '@/lib/glyph_codec';
import { showError, showInfo } from '@/lib/notify';
import ffmpegService from '@/lib/ffmpeg_service';
import { closeProject, countBlocks, resetProject, useAppStore } from '@/store';

const canContainGlyphs = ({ name, type }: File) =>
  /\.(ogg|opus)$/i.test(name) || /ogg|opus/.test(type);

/** Loads the glyphs stored inside an .ogg, moved to match audio trimmed at `trimStart` seconds. */
async function importGlyphs(file: File, trimStart: number): Promise<boolean> {
  if (!canContainGlyphs(file)) return false;
  try {
    await ffmpegService.load();
    const encoded = await ffmpegService.getGlyphData(file);
    const blocks = encoded && restoreGlyphs(encoded);
    if (!blocks) return false;
    return useAppStore.getState().importBlocks(fitToAudio(blocks, Infinity, -trimStart * 1000));
  } catch (error) {
    console.error('Could not read glyph data:', error);
    showError('Could not read the glyphs in this file', 'Check your connection and try again.');
    return false;
  }
}

export type Song = { name: string; file: File; url: string };

/** Asks before removing blocks, if there are any. */
async function canRemoveBlocks(title: string, action: string): Promise<boolean> {
  if (countBlocks(useAppStore.getState().items) === 0) return true;
  return confirm({
    title,
    description: 'This removes your blocks. Export the project first to keep them.',
    action
  });
}

/** Lines the beat grid up with the song, or hides it for music without a steady beat. */
async function findBeats(file: File) {
  try {
    const buffer = await decodeAudio(file);
    const grid = detectBeatGrid(buffer.getChannelData(0), buffer.sampleRate);
    const { updateSettings } = useAppStore.getState();
    if (grid) updateSettings({ bpm: grid.bpm, beatOffset: grid.offset, hasBeatGrid: true });
    else updateSettings({ beatOffset: 0, hasBeatGrid: false });
  } catch (error) {
    console.error('Could not find the tempo:', error);
  }
}

/** The song being edited, from choosing a file to saving the finished ringtone. */
export function useAudioProject() {
  const [pickedFile, setPickedFile] = useState<File | null>(null);
  const [song, setSong] = useState<Song | null>(null);
  const [exportState, setExportState] = useState<'idle' | 'saving' | 'done'>('idle');

  /** Opens `file` in the trim dialog, or lets the user choose one. */
  const pick = async (file?: File) => {
    if (!(await canRemoveBlocks('Replace the song?', 'Replace'))) return;
    const picked = file ?? (await pickFile('audio/*,.ogg,.opus,.flac,.m4a'));
    if (picked) setPickedFile(picked);
  };

  const open = async (trimmed: Blob, trimStart: number) => {
    const original = pickedFile!;
    setPickedFile(null);
    resetProject();
    const hasGlyphs = await importGlyphs(original, trimStart);
    const file = new File([trimmed], 'trimmed_audio.wav', { type: 'audio/wav' });
    if (song) URL.revokeObjectURL(song.url);
    setSong({ name: original.name, file, url: URL.createObjectURL(file) });
    void findBeats(file);
    showInfo(
      'Audio Loaded',
      hasGlyphs ? 'Its glyphs were loaded too.' : 'Tap a light to add your first block.',
      1500
    );
  };

  const discard = () => {
    if (song) URL.revokeObjectURL(song.url);
    setSong(null);
    closeProject();
  };

  const close = async () => {
    if (await canRemoveBlocks('Close the song?', 'Close')) discard();
  };

  const fail = () => {
    showError('Could not load this audio', 'Please try another file.', 2500);
    discard();
  };

  const save = async () => {
    if (!song || exportState === 'saving') return;
    const { items, audioDuration, phoneModel } = useAppStore.getState();
    const csv = generateCSV(items, audioDuration);
    if (!csv || !validateCSV(csv)) {
      showError('Could not save', 'Export your project as .json to keep your work.', 2500);
      return;
    }
    setExportState('saving');
    try {
      await ffmpegService.load();
      await ffmpegService.saveOutput(song.file, encodeGlyphData(csv), phoneModel);
      setExportState('done');
    } catch (error) {
      console.error('Saving failed:', error);
      showError('Could not save', 'Export your project as .json, reload and try again.', 4000);
      setExportState('idle');
    }
  };

  return {
    pickedFile,
    song,
    exportState,
    closeExport: () => setExportState('idle'),
    pick,
    cancelPick: () => setPickedFile(null),
    open,
    close,
    discard,
    fail,
    save
  };
}
