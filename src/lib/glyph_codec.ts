import { deflate, inflate } from 'pako';
import { csvToBlocks } from './csv';
import type { GlyphStore } from './glyph_model';

const kChunkSize = 0x8000;

/** Nothing's encoding for the AUTHOR and CUSTOM1 tags: zlib at the highest level, then base64. */
export function encodeGlyphData(input: string): string {
  const bytes = deflate(input, { level: 9 });
  let binary = '';
  // Spreading all bytes into one call overflows the stack on long songs.
  for (let i = 0; i < bytes.length; i += kChunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + kChunkSize));
  }
  return btoa(binary);
}

function decodeGlyphData(base64: string): string {
  const binary = atob(base64.replace(/[^A-Za-z0-9+/=]/g, ''));
  return inflate(
    Uint8Array.from(binary, (char) => char.charCodeAt(0)),
    { toText: true }
  );
}

/** The CSV in the first AUTHOR tag that can be decoded. */
export function decodeGlyphs(candidates: string[]): string | undefined {
  for (const candidate of candidates) {
    try {
      const csv = decodeGlyphData(candidate);
      if (csv) return csv;
    } catch (error) {
      console.warn('Could not decode glyph data:', error);
    }
  }
}

export function restoreGlyphs(candidates: string[]): GlyphStore | undefined {
  const csv = decodeGlyphs(candidates);
  return csv ? csvToBlocks(csv) : undefined;
}
