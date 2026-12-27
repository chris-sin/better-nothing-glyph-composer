import { CameraIsland, Lens, Screws, Seams, Wordmark } from '../hardware';
import {
  at,
  kPlate,
  kRaisedPlate,
  type PhoneDrawing,
  segmentedArc,
  kFlash,
  kRedAccent
} from '../shapes';

export const phone3a: PhoneDrawing = {
  buttons: {
    left: [
      [248, 53],
      [366, 37]
    ],
    right: [
      [234, 51],
      [297, 50]
    ]
  },
  Hardware: () => (
    <>
      <Seams d="M117 57V34M134 45.5Q138 47 142 47H218V28M219 57V47M264 101H310" />
      <rect {...kPlate} x={27} y={300} width={47} height={46} rx={2} />
      <circle {...kRaisedPlate} cx={50.5} cy={323} r={21.5} />
      <path
        {...kRaisedPlate}
        d="M74 300H214C270 302 307 340 308 392V505.5H266L257 497Q252 499 255 505L261 512V670H209V644L215 640V402H222Q225 398 222 393H33V383H27V346H74Z"
      />
      <path
        {...kPlate}
        d="M122 393H183V520Q183 525.5 188 525.5H214V589H186C146 586 122 556 122 520Z"
      />
      <Seams d="M26 484H120V670M120 597H214M261 597H314M120 393V484" />
      <path
        d="M35 354H214C252 356 262 372 262 402V494M35 370H210C240 371 246 384 246 402V670M74 316H214C260 319 290 350 291 392V505M137 393V516C138 548 160 572 190 574H214"
        stroke="rgb(255 255 255 / 0.05)"
      />
      <path d="M26 298H314" stroke="#050608" strokeWidth={2} />
      <path d="M210 285H247" stroke="#050608" strokeWidth={3} strokeLinecap="round" />
      <rect x={288} y={275} width={20} height={21.5} rx={1} fill={kRedAccent} />
      <circle cx={271.5} cy={69} r={10} fill="#0c0d10" stroke="#2c303a" />
      <circle cx={271.5} cy={69} r={3} fill="#3a3d4c" />
      <circle {...kRaisedPlate} cx={169} cy={163} r={115.7} />
      <circle cx={143} cy={84.5} r={15.5} fill="#0a0b0e" stroke="#3a3d4c" />
      <circle {...kFlash} cx={143} cy={84.5} r={6.5} />
      <CameraIsland x={68} y={114} width={201.5} height={97} />
      <rect
        x={87}
        y={131}
        width={164.5}
        height={61}
        rx={30.5}
        fill="#1a1c23"
        stroke="#3a3d4c"
        strokeWidth={1.2}
      />
      <rect x={91} y={137} width={102.5} height={49.5} rx={24.7} fill="#08090b" />
      <Lens x={117} y={161.7} r={13.5} />
      <Lens x={169} y={161.7} r={9.5} />
      <Lens x={222} y={161.2} r={21.3} />
      <Screws
        at={[
          [43, 42],
          [123, 43],
          [296, 46],
          [37, 100],
          [37, 210],
          [140, 606],
          [141, 655],
          [293, 654]
        ]}
      />
      <Wordmark y={618} />
    </>
  ),
  lights: [
    at(82, 102, segmentedArc(20, [168.7, 163.2, 127.3], -161.7, -120.9)),
    at(290, 246, segmentedArc(11, [168.9, 163.4, 126.8], -13.9, 31.1)),
    // Almost straight, and counted from the bottom right to the top left.
    at(50, 256, segmentedArc(5, [233.8, 118.2, 207.8], 138, 149.4))
  ]
};
