import { Coil, Lens, Ribbon, Screws, Seams, Wordmark } from '../hardware';
import {
  arc,
  at,
  kPlate,
  kRaisedPlate,
  type PhoneDrawing,
  segmentedArc,
  segmentedBar,
  strip,
  kFlash,
  kRedAccent
} from '../shapes';

const kRing: [x: number, y: number, r: number] = [170, 349.9, 167.1];
const kHole = { fill: '#0c0d10', stroke: '#2c303a' };

export const phone2: PhoneDrawing = {
  buttons: {
    left: [[264, 68]],
    right: [
      [241, 51],
      [304, 50]
    ]
  },
  Hardware: () => (
    <>
      <path {...kPlate} d="M103 29H272V58L219 124Q202 143 202 154V169H122V72Q122 46 103 37Z" />
      <path {...kRaisedPlate} d="M312 76.5A46.5 46.5 0 0 0 312 169.5Z" />
      <rect x={297} y={121} width={15.5} height={4} rx={2} fill={kRedAccent} />
      <circle {...kRaisedPlate} cx={137} cy={85.5} r={11.5} />
      <circle cx={137} cy={85.5} r={2.5} fill="#6b6d78" />
      <rect {...kFlash} x={130.5} y={103} width={13.5} height={33} rx={6.7} />
      <circle {...kRaisedPlate} cx={241.5} cy={150} r={14.5} />
      <rect {...kHole} x={237.5} y={142} width={8} height={15.5} rx={4} />
      <rect {...kHole} x={276} y={182.5} width={18} height={17.5} rx={3} />
      <Seams d="M27 197H74L98 184Q108 179 119.5 176V72Q119 46 101 34" />
      <Coil y={349.7} left={40.6} right={298.4} r={157.5} />
      <circle {...kRaisedPlate} cx={287.5} cy={355} r={5} />
      <path
        {...kPlate}
        d="M124 531H280Q312 536 312 568V632H288Q279 632 279 641V670H98Q108 658 108 636V572Q110 542 124 531Z"
      />
      <Seams d="M108 593H157V653A12.5 12.5 0 0 0 182 653V627L203 601H312M238 670V660A10 10 0 0 1 258 660V670" />
      <rect {...kHole} x={220} y={601} width={46} height={10} rx={5} />
      <Ribbon />
      <Screws
        at={[
          [125, 38.5],
          [301, 45.5],
          [134.5, 608.5],
          [38, 658.5],
          [143, 659],
          [291.5, 662]
        ]}
      />
      <Wordmark y={619} />
      <rect x={33} y={35} width={79} height={144.5} rx={39.5} fill="#14151a" stroke="#2c2e38" />
      <Lens x={72.5} y={74.3} r={27.8} />
      <Lens x={72.5} y={139.3} r={27.8} />
    </>
  ),
  lights: [
    at(72, 110, strip('M 38.6 119 V 74.6 A 33.9 33.9 0 0 1 106.4 74.6', 10.8, 'butt')),
    at(72, 194, strip('M 106.4 107 V 140 A 33.9 33.9 0 0 1 50.7 166', 10.8, 'butt')),
    at(234, 84, strip('M 225 125.4 L 281.7 58.6')),
    at(246, 216, segmentedArc(16, kRing, -38.9, -98.6)),
    at(80, 236, strip(arc(...kRing, -114.6, -141.2))),
    at(54, 310, strip('M 35.5 275 V 345')),
    at(92, 476, strip(arc(...kRing, 142.1, 82))),
    at(262, 470, strip(arc(...kRing, 65.9, 38.6))),
    at(284, 382, strip('M 303.8 355 V 408.3')),
    at(186, 654, strip('M 169.7 646.3 V 652.3')),
    at(204, 592, segmentedBar(8, 169.7, 627.3, 559.2))
  ]
};
