import { Lens, Screws, Seams, Wordmark } from '../hardware';
import { kFlash, kPlate, kRaisedPlate, kRedAccent, type MatrixPhoneDrawing } from '../shapes';

/** Measured on product photos. */
export const phone3: MatrixPhoneDrawing = {
  buttons: {
    left: [
      [268, 50],
      [366, 40]
    ],
    right: [
      [235, 51],
      [301, 51]
    ]
  },
  matrix: { cx: 265.3, cy: 77.7, size: 78.8 },
  Hardware: () => (
    <>
      <Seams d="M28 127.5H312M28 222.5H122M219 28V127M217.5 127V671M121.5 127V671" />
      <path {...kRaisedPlate} d="M48 63L68 38A28 28 0 0 1 107 76L83 98Z" />
      <circle {...kPlate} cx={87.5} cy={55} r={13} />
      <circle cx={87.5} cy={55} r={3.2} fill="#050608" />
      <Lens x={55} y={87} r={27.3} />
      <rect x={44} y={69} width={23} height={36} rx={5} stroke="#2c303a" />
      <circle {...kPlate} cx={170} cy={77.5} r={44} />
      <circle {...kRaisedPlate} cx={170} cy={73} r={39} />
      <circle {...kFlash} cx={170} cy={78} r={8.2} />
      <path {...kPlate} d="M218.5 128.5A93.5 93.5 0 0 1 218.5 315.5Z" />
      <g stroke="rgb(255 255 255 / 0.07)">
        {[80, 66, 52, 38, 24].map((r) => (
          <path key={r} d={`M218.5 ${222 - r}A${r} ${r} 0 0 1 218.5 ${222 + r}`} />
        ))}
      </g>
      <path d="M219 222H266" stroke="#050608" strokeWidth={2} />
      <rect {...kPlate} x={122.5} y={223} width={95} height={280} />
      <rect {...kRaisedPlate} x={122.5} y={504} width={95} height={23} />
      <circle {...kRaisedPlate} cx={282.5} cy={326.5} r={25.3} />
      <rect {...kPlate} x={252.5} y={356} width={59.5} height={59} />
      <circle {...kRaisedPlate} cx={282.5} cy={385} r={26} />
      <Seams d="M28 426H36Q40 426 40 430V531Q40 535 36 535H28M312 426H305Q299.5 426 299.5 432V529Q299.5 535 305 535H312M122 597H217" />
      <path {...kRaisedPlate} d="M133 670V634Q133 607 160 607H179Q206 607 206 634V670Z" />
      <rect x={123} y={206} width={16.5} height={16.5} fill={kRedAccent} />
      <Lens x={74} y={174.5} r={30} />
      <Lens x={170} y={174.5} r={30} />
      <Screws
        at={[
          [42, 45],
          [123, 38],
          [36.5, 656],
          [142.5, 658.5],
          [190.5, 625.5]
        ]}
      />
      <Wordmark x={49} y={598} />
      <circle cx={265.3} cy={77.7} r={45} fill="#070709" stroke="#3a3d4c" strokeWidth={1.6} />
    </>
  )
};
