import { Lens, Screws, Seams, Wordmark } from '../hardware';
import { kFlash, kPlate, kRaisedPlate, kRedAccent, type MatrixPhoneDrawing } from '../shapes';

/** Measured on product photos. Its back is plain metal around a clear camera island. */
export const phone4aPro: MatrixPhoneDrawing = {
  buttons: {
    left: [
      [202, 39],
      [251, 39],
      [323, 40]
    ],
    right: [[202, 39]]
  },
  matrix: { cx: 232.3, cy: 109.7, size: 95 },
  Hardware: () => (
    <>
      <Seams d="M80 28V31M258 28V31M25 120H27M313 120H315M25 189H27M313 189H315" />
      <rect {...kRaisedPlate} x={27} y={30} width={286} height={208} rx={52} strokeWidth={2} />
      <rect {...kPlate} x={36} y={39} width={268} height={190} rx={44} />
      <path d="M168 218Q196 206 200 178Q206 168 226 170Q280 172 294 132" stroke="#2c303a" />
      <circle cx={86.9} cy={89.9} r={36.5} fill="#08090b" stroke="#444857" strokeWidth={2} />
      <Lens x={86.9} y={89.9} r={17} />
      <rect
        x={49.7}
        y={143.7}
        width={132.3}
        height={73}
        rx={36.5}
        fill="#08090b"
        stroke="#444857"
        strokeWidth={2}
      />
      <Lens x={86.9} y={180} r={16} />
      <Lens x={143.5} y={180} r={13} />
      <circle {...kRaisedPlate} cx={148.5} cy={71.4} r={12} />
      <circle cx={148.5} cy={71.4} r={3} fill="#050608" />
      <circle {...kRaisedPlate} cx={148.5} cy={107.6} r={15} />
      <circle {...kFlash} cx={148.5} cy={107.6} r={7} />
      <rect {...kRaisedPlate} x={200} y={202.6} width={67} height={18} rx={6} />
      <rect x={277.4} y={164.3} width={15.7} height={15.7} fill={kRedAccent} />
      <Screws
        at={[
          [283.8, 58.7],
          [43.2, 143.8],
          [189.7, 216],
          [285.2, 192]
        ]}
      />
      <circle cx={58.3} cy={639.4} r={25.8} stroke="#2c303a" strokeWidth={1.5} />
      <Wordmark x={57.5} y={587.6} />
      <circle cx={232.3} cy={109.7} r={57.7} fill="#070709" stroke="#3a3d4c" strokeWidth={1.6} />
    </>
  )
};
