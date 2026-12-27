import { CameraIsland, Lens, Screws, Seams, Slits, Wordmark } from '../hardware';
import {
  arc,
  at,
  kPlate,
  kRaisedPlate,
  type PhoneDrawing,
  segmentedArc,
  strip,
  kFlash,
  kRedAccent
} from '../shapes';

/** The lights follow a circle around the cameras. */
const kRing: [x: number, y: number, r: number] = [168.1, 159.8, 128.6];
const kWidth = 10.6;

const createDrawing = (accent: string): PhoneDrawing => ({
  buttons: {
    left: [[267, 61]],
    right: [
      [242, 50],
      [304, 50]
    ]
  },
  Hardware: () => (
    <>
      <Seams d="M120 55V44Q120 32 128 32Q137 32 138 43H223M223 28V56M267 92H314" />
      <path
        {...kRaisedPlate}
        d="M34 298C36 356 70 400 118 400.5Q100 402 86 416L60 442Q52 450 42 450H25V637A34 34 0 0 0 59 671H117.5V600H210L217 592H267V581Q267 553 239 553H134Q117 553 117 536V517Q117 511 121 507L133 497H212A97 97 0 0 0 238 306.6H128V298Z"
      />
      <Slits d="M80 306C84 336 104 352 130 352H216A48 48 0 0 1 216 448H117L71 494V629M122 400.5H216" />
      <rect {...kPlate} x={118} y={600.5} width={104} height={70} rx={3} />
      <path d="M25 296.5H315" stroke="#050608" strokeWidth={2} />
      <rect x={290.5} y={269} width={24.5} height={26} rx={1} fill={accent} />
      <circle {...kRaisedPlate} cx={169.3} cy={160.4} r={117} />
      <circle {...kPlate} cx={247.5} cy={106.5} r={16} />
      <circle {...kFlash} cx={247.5} cy={106.5} r={5.8} />
      <circle {...kRaisedPlate} cx={274} cy={72} r={10.5} />
      <circle cx={274} cy={72} r={3} fill="#08090b" />
      <CameraIsland x={91} y={115.5} width={161} height={91.5} />
      <rect x={101.5} y={126.5} width={140} height={67.5} rx={33.7} fill="#101116" />
      <Lens x={134} y={158.5} r={29.3} />
      <Lens x={205.5} y={158.5} r={29.3} />
      <Screws
        at={[
          [41, 41],
          [128, 40.5],
          [33, 93],
          [33, 199],
          [303, 92],
          [135, 605],
          [143, 659],
          [196, 659]
        ]}
      />
      <Wordmark y={623} />
    </>
  ),
  lights: [
    at(82, 100, segmentedArc(24, kRing, -162.1, -117.6, kWidth)),
    at(286, 226, strip('M 300 115.4 V 203.6', kWidth)),
    at(50, 252, strip(arc(...kRing, 153.8, 134.5), kWidth))
  ]
});

export const phone2a = createDrawing(kRedAccent);
/** The same phone, but its square is grey. */
export const phone2aPlus = createDrawing('#8a8d98');
