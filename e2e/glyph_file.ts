import { inflateSync } from 'zlib';

/** Reads a tag out of an Ogg file the way the Composer app does, without FFmpeg. */
export function readTag(file: Buffer, name: string): string {
  const pages: Buffer[] = [];
  for (let at = 0; at < file.length;) {
    const segments = file[at + 26];
    const body = at + 27 + segments;
    const size = file.subarray(at + 27, body).reduce((sum, length) => sum + length, 0);
    pages.push(file.subarray(body, body + size));
    at = body + size;
  }
  const stream = Buffer.concat(pages);
  const tag = stream.indexOf(`${name}=`);
  if (tag < 0) throw new Error(`The file has no ${name} tag`);
  const length = stream.readUInt32LE(tag - 4);
  return stream.toString('utf8', tag + name.length + 1, tag + length);
}

/** The brightness of every zone, one row per frame. */
export const readGlyphRows = (file: Buffer): number[][] =>
  inflateSync(Buffer.from(readTag(file, 'AUTHOR'), 'base64'))
    .toString()
    .split('\r\n')
    .map((row) => row.replace(/,$/, '').split(',').map(Number));
