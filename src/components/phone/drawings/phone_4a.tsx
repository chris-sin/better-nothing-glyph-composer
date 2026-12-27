import { CameraIsland, Lens, Screws, Seams, Wordmark } from '../hardware';
import {
  barLight,
  barLights,
  kFlash,
  kPlate,
  kRaisedPlate,
  kRedAccent,
  type PhoneDrawing
} from '../shapes';

const [kBarX, kBarTop] = [305.2, 83.4];

/** Drawn after the images in Nothing's Glyph Developer Kit. */
export const phone4a: PhoneDrawing = {
  buttons: {
    left: [
      [155, 40],
      [203, 41],
      [276, 41]
    ],
    right: [[180, 40]]
  },
  Hardware: () => (
    <>
      <path {...kPlate} d="M27 236H92V199L66 188H27ZM265 236H314V199H288L265 213Z" />
      <Seams d="M27 78H62M118 31V50H172L182 40M212 50H262L282 78H314M27 236.5H314M92 199V236M265 213V236" />
      <rect {...kRaisedPlate} x={44} y={50} width={251} height={149.5} rx={74.7} />
      <rect x={52} y={58} width={235} height={133.5} rx={66.7} stroke="rgb(255 255 255 / 0.05)" />
      <rect x={60} y={66} width={219} height={117.5} rx={58.7} stroke="rgb(255 255 255 / 0.05)" />
      <rect x={72} y={78} width={200} height={100} rx={50} fill="#0c0d10" />
      <CameraIsland x={85} y={91} width={170} height={69} />
      <rect x={98} y={103} width={92} height={46} rx={23} fill="#08090b" />
      <Lens x={121} y={126} r={14} />
      <Lens x={167} y={126} r={12} />
      <Lens x={220} y={126} r={25} />
      <circle cx={192} cy={60} r={15} fill="#0a0b0e" stroke="#3a3d4c" />
      <circle {...kFlash} cx={192} cy={60} r={7} />
      <g {...kPlate}>
        <rect x={103} y={212} width={47} height={18} rx={4} />
        <rect x={185.5} y={212} width={42} height={18} rx={4} />
        <rect x={233} y={212} width={26} height={18} rx={4} />
      </g>
      <rect x={kBarX - 7} y={kBarTop + 97} width={14} height={15} fill={kRedAccent} />
      <path
        {...kRaisedPlate}
        d="M45 291Q45 256 80 256H224Q295 256 295 327V637Q295 650 282 650H168Q128 650 128 609V451Q128 426 105 415L67 397Q45 386 45 353Z"
      />
      <g stroke="#2c303a">
        <rect x={67.5} y={279} width={20.5} height={31} rx={10} />
        <rect x={155} y={314} width={83} height={31} rx={15.5} />
        <rect x={176} y={412} width={72} height={190} rx={14} />
        <path d="M129 471H135Q140 471 140 476V550Q140 555 135 555H129M295 471H288Q282 471 282 477V549Q282 555 288 555H295" />
      </g>
      <rect {...kPlate} x={44} y={606.5} width={61} height={34.5} rx={8} />
      <g fill="#050608">
        {[78, 88, 98.5, 108.5].map((x) => (
          <rect key={x} x={x} y={579} width={6} height={11} rx={2} />
        ))}
      </g>
      <Screws
        at={[
          [44.5, 49.7],
          [204, 36],
          [294, 48],
          [35, 141.5],
          [60.5, 225],
          [168, 225],
          [281, 223],
          [151, 614],
          [191, 626],
          [41, 655],
          [280, 662]
        ]}
      />
      <Wordmark y={584} />
    </>
  ),
  lights: barLights(kBarX, kBarTop, 6)
};

/** With the red recording light, which Nothing's own app leaves out. */
export const phone4aWithRed: PhoneDrawing = {
  ...phone4a,
  lights: [...phone4a.lights, barLight(kBarX, kBarTop, 6, true)]
};
