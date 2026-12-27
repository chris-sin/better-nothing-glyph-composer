/** The app's initials as they would look on a Glyph Matrix, with a light that sweeps over them. */
const LETTERS = [
  ['######.', '##...##', '##...##', '######.', '##...##', '##...##', '######.'],
  ['##...##', '###..##', '####.##', '##.####', '##..###', '##...##', '##...##'],
  ['.#####.', '##...##', '##.....', '##.####', '##...##', '##...##', '.#####.'],
  ['.#####.', '##...##', '##.....', '##.....', '##.....', '##...##', '.#####.']
];
const CELL = 16;
const GAP = 2;
const MARGIN = { x: 5, y: 4 };
const WIDTH = MARGIN.x * 2 + LETTERS.length * (7 + GAP) - GAP;
const HEIGHT = MARGIN.y * 2 + 7;
const SECONDS = 4;

const isLit = (x: number, y: number) => {
  const inLetters = x - MARGIN.x;
  const letter = LETTERS[Math.floor(inLetters / (7 + GAP))];
  return letter?.[y - MARGIN.y]?.[inLetters % (7 + GAP)] === '#';
};

export function drawTitle() {
  const range = (count: number) => Array.from({ length: count }, (_, i) => i);
  const dots = (x: number, wantsLit: boolean) =>
    range(HEIGHT)
      .filter((y) => isLit(x, y) === wantsLit)
      .map((y) => `<circle cx="${(x + 0.5) * CELL}" cy="${(y + 0.5) * CELL}" r="6"/>`)
      .join('');
  // Each column starts a little later, which makes the light move.
  const lit = range(WIDTH)
    .filter((x) => dots(x, true))
    .map((x) => `<g style="animation-delay:${(x * 0.045).toFixed(2)}s">${dots(x, true)}</g>`);
  const [width, height] = [WIDTH * CELL, HEIGHT * CELL];

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="BNGC">
<style>
g g{animation:sweep ${SECONDS}s ease-in-out infinite}
@keyframes sweep{0%,30%,100%{opacity:1}12%{opacity:.35}}
@media (prefers-reduced-motion:reduce){g g{animation:none}}
</style>
<rect width="${width}" height="${height}" rx="28" fill="#0a0a0b"/>
<g fill="#1d1d20">${range(WIDTH)
    .map((x) => dots(x, false))
    .join('')}</g>
<g fill="#fff">${lit.join('')}</g>
<circle cx="${(WIDTH - 2.5) * CELL}" cy="${2.5 * CELL}" r="6" fill="#d71921"/>
</svg>
`;
}
