import { Coil, Lens, Ribbon, Screws, Seams, Wordmark } from '../hardware';
import {
  arc,
  at,
  kPlate,
  kRaisedPlate,
  type PhoneDrawing,
  polar,
  segmentedBar,
  strip,
  kFlash
} from '../shapes';

/** The ring around the coil. Its sides are straight, with rounded corners between. */
const kRing = [170, 345.8, 171.1] as const;
const kArcTo = 'A 171.1 171.1 0 0 0';
const kCornerTo = 'A 16 16 0 0 0';
/** Half the gap between two parts of the ring, in degrees. */
const kGap = 1.9;

const camera = at(
  119,
  58,
  strip('M99.8 71A32.6 32.6 0 0 0 34.6 71.4V133A32.6 32.6 0 0 0 99.8 133V113', 11, 'butt')
);
const slash = at(236, 84, strip('M 227 127 L 284 58.7'));
const usbDot = at(186, 655, strip('M 170 650.4 V 653.2'));

export const phone1: PhoneDrawing = {
  buttons: {
    left: [[259, 70]],
    right: [
      [202, 54],
      [267, 53]
    ]
  },
  Hardware: () => (
    <>
      <path
        {...kPlate}
        d="M146 31H258Q265 31 265 38V58Q265 66 260 71L192 151Q186 158 178 158H143Q134 158 134 149V43Q134 31 146 31Z"
      />
      <path {...kRaisedPlate} d="M267 96H314V159H267Q252 144 252 127Q252 110 267 96Z" />
      <circle cx={292} cy={127.5} r={11} fill="#0c0d10" stroke="#2c303a" />
      <circle cx={292} cy={127.5} r={3.2} fill="#c2181f" />
      <rect {...kPlate} x={106} y={72} width={27} height={66} rx={2} />
      <circle {...kRaisedPlate} cx={120} cy={88} r={10.5} />
      <rect {...kFlash} x={113} y={113} width={14} height={14} rx={3.5} />
      <Seams d="M106 163H163" />
      <Coil y={345.8} left={39.5} right={300.5} r={159} />
      <path {...kRaisedPlate} d="M277 346H301V379Z" />
      <path
        {...kPlate}
        d="M132 532H314V594H296Q273 598 273 622V670H157V612L133 640V670H109V572Q112 548 132 532Z"
      />
      <Ribbon />
      <Screws
        at={[
          [125, 38.5],
          [251.5, 57.5],
          [305, 78.5],
          [34, 204],
          [133, 601],
          [36, 654],
          [143, 658],
          [292, 662]
        ]}
      />
      <Wordmark />
      <Lens x={67.2} y={70.6} r={27} />
      <Lens x={67.2} y={132.4} r={27} />
    </>
  ),
  lights: [
    camera,
    slash,
    at(
      170,
      192,
      strip(
        `M 301.1 235.8 ${kArcTo} 36.5 238.8 ${kCornerTo} 33 248.8 V 442.8 ${kCornerTo} 36.5 452.8 ${kArcTo} 303.5 452.8 ${kCornerTo} 307 442.8 V 351`
      )
    ),
    at(186, 592, strip('M 170 557.9 V 626.7')),
    usbDot
  ]
};

/** The same lights, with the ring in four parts and the bottom bar in eight. */
export const phone1With15Zones: PhoneDrawing = {
  ...phone1,
  lights: [
    camera,
    slash,
    at(
      88,
      466,
      strip(`M 33 351 V 442.8 ${kCornerTo} 36.5 452.8 ${kArcTo} ${polar(...kRing, 74 + kGap)}`)
    ),
    at(
      254,
      466,
      strip(`M ${polar(...kRing, 74 - kGap)} ${kArcTo} 303.5 452.8 ${kCornerTo} 307 442.8 V 351`)
    ),
    at(236, 226, strip(arc(...kRing, -40, -107 + kGap))),
    at(
      88,
      236,
      strip(`M ${polar(...kRing, -107 - kGap)} ${kArcTo} 36.5 238.8 ${kCornerTo} 33 248.8 V 340.6`)
    ),
    usbDot,
    at(202, 592, segmentedBar(8, 170, 626.7, 557.9))
  ]
};
