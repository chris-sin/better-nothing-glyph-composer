/**
 * Makes the pictures of the README and the one shown with shared links: `bun run readme-images`.
 * Needs FFmpeg and a running server; set `URL` if it is not on 4173.
 */
import { execFileSync } from 'child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { chromium, type Page } from '@playwright/test';
import { drawLine, loadMatrixSong, openDrawing, pickEffect } from '../matrix';
import { drawTitle } from './title';

/** One or two of every kind. */
const LOOP_EFFECTS = [
  ...['spiral', 'kaleidoscope', 'equalizer', 'turntable', 'bubbles'],
  ...['tomoe', 'pixel-pet', 'night-drive', 'wireframe', 'fireworks']
];
/** Puts only those effects in one big grid, without the search above it. */
const LOOP_STYLE = `
  [aria-label="Light effects"] > :not(:last-child), [data-category] h3,
  [data-effect]${LOOP_EFFECTS.map((id) => `:not([data-effect="${id}"])`).join('')} { display: none !important }
  [aria-label="Light effects"] > :last-child { display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px 12px; overflow: hidden }
  [data-category], [data-category] > div { display: contents }
  [data-effect] { border-color: transparent !important }`;

const SONG = 'e2e/assets/house.mp3';
const baseURL = process.env.URL ?? 'http://localhost:4173';
const browser = await chromium.launch();

async function openPage(viewport = { width: 1440, height: 900 }) {
  const page = await browser.newPage({ baseURL, viewport, deviceScaleFactor: 2 });
  await page.addInitScript(() => {
    localStorage.setItem('hasSeenTour', 'true');
    localStorage.setItem('hasSeenMatrixTour', 'true');
  });
  return page;
}

async function save(page: Page, name: string) {
  await page.mouse.move(0, 0);
  await page.waitForTimeout(800);
  await page.screenshot({ path: `demo/${name}.png` });
  await page.close();
}

async function playFor(page: Page, ms: number) {
  const play = page.getByLabel('Toggle play or pause button');
  await play.click();
  await page.waitForTimeout(ms);
  await play.click();
}

/** Phone (2) with a show made by auto mode. */
async function showTimeline() {
  const page = await openPage();
  await page.goto('/');
  await page.getByRole('radio', { name: 'Phone (2)', exact: true }).click();
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Choose a song' }).click();
  await (await chooser).setFiles(SONG);
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('tab', { name: 'Auto' }).click();
  await page.getByRole('button', { name: 'Rhythm', exact: true }).click();
  await page.getByRole('button', { name: 'Make the light show' }).click();
  await page.locator('[data-drag-handler]').first().waitFor();
  await page.getByTitle('Show every light as one row').click();
  await playFor(page, 3420);
  await save(page, 'timeline');
}

async function showEffects() {
  const page = await openPage();
  await loadMatrixSong(page, SONG);
  await pickEffect(page, 'sunburst');
  await playFor(page, 3000);
  await save(page, 'effects');
}

/** A face, of which only the left half is drawn. */
async function showDrawing() {
  const page = await openPage();
  await loadMatrixSong(page, SONG, '/np4a-pro');
  await page.getByRole('button', { name: 'No effect' }).click();
  await openDrawing(page);
  await page.keyboard.press('m');
  const drawFace = async (eyeRow: number) => {
    await drawLine(page, 13, [3, eyeRow], [3, 5]);
    await drawLine(page, 13, [4, eyeRow], [4, 5]);
    await drawLine(page, 13, [2, 8], [3, 9]);
    await drawLine(page, 13, [4, 10], [6, 10]);
  };
  await drawFace(3);
  await page.keyboard.press('ArrowRight');
  await drawFace(5);
  await save(page, 'drawing');
}

/** The previews of some effects, as a loop. */
async function showLoop() {
  const [fps, seconds] = [20, 5];
  const page = await openPage({ width: 1440, height: 1000 });
  await page.clock.install();
  await loadMatrixSong(page, SONG);
  await page.addStyleTag({ content: LOOP_STYLE });
  await page.setViewportSize({ width: 1240, height: 1100 });
  await page.waitForTimeout(3000);
  const folder = mkdtempSync(path.join(tmpdir(), 'readme-'));
  const panel = page.getByRole('region', { name: 'Light effects' });
  // The clock stands still between two pictures, so that no frame is late.
  await page.clock.pauseAt(Date.now() + 60_000);
  for (let i = 0; i < fps * seconds; i++) {
    await page.clock.runFor(1000 / fps);
    await panel.screenshot({ path: `${folder}/${String(i).padStart(3, '0')}.png` });
  }
  execFileSync('ffmpeg', [
    ...['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', `${folder}/%03d.png`],
    '-vf',
    'scale=880:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=48[p];[b][p]paletteuse=dither=none',
    'demo/effects.gif'
  ]);
  rmSync(folder, { recursive: true });
  await page.close();
}

/** 1200×630, the size that chats and social media expect. */
async function showShareImage() {
  const page = await openPage({ width: 1200, height: 630 });
  await page.goto('/');
  await page.evaluate(async (title) => {
    document.body.innerHTML = `
      <div style="position:fixed;inset:0;background:#0a0a0b;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:36px">
        <div style="width:1000px">${title}</div>
        <p style="font:46px ndot">Better Nothing Glyph Composer</p>
        <p style="font:26px 'Space Grotesk Variable';color:#a1a1aa">Turn your songs into light for every Nothing Phone</p>
      </div>`;
    document.querySelectorAll('svg g').forEach((g) => ((g as SVGElement).style.animation = 'none'));
    await document.fonts.ready;
  }, drawTitle());
  await page.waitForTimeout(500);
  await page.screenshot({ path: 'public/og-image.png', scale: 'css' });
  await page.close();
}

writeFileSync('demo/title.svg', drawTitle());
await Promise.all([showTimeline(), showEffects(), showDrawing(), showShareImage()]);
await showLoop();
await browser.close();
