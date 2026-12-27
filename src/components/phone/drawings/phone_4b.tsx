import { Lens, Screws, Seams, Wordmark } from '../hardware';
import { barLights, kFlash, kPlate, kRaisedPlate, kRedAccent, type PhoneDrawing } from '../shapes';

const [kBarX, kBarTop] = [278.6, 98.4];

/** Only the top is see-through. Drawn after the images in Nothing's Glyph Developer Kit. */
export const phone4b: PhoneDrawing = {
  buttons: {
    left: [
      [173, 71],
      [269, 41]
    ],
    right: [[173, 34]]
  },
  Hardware: () => (
    <>
      <rect x={13} y={16} width={314} height={668} rx={46} fill="#191b21" />
      <rect
        x={13}
        y={16}
        width={314}
        height={204}
        rx={46}
        fill="#24262f"
        stroke="#444857"
        strokeWidth={1.6}
      />
      <rect x={23} y={27} width={299} height={184.5} rx={36} fill="#1d2028" stroke="#0c0d10" />
      <path
        d="M24 61H284Q287 61 287 64V210.5H60Q24 210.5 24 174Z"
        fill="#121318"
        stroke="#0c0d10"
      />
      <Seams d="M24 52.5H138M154 52.5H288L297 45.5M294.5 60V210" />
      <Lens x={65} y={67.5} r={29} />
      <Lens x={65} y={143.5} r={29} />
      <rect {...kRaisedPlate} x={124} y={76} width={60} height={31} rx={15.5} />
      <circle {...kFlash} cx={139.3} cy={91.5} r={8.4} />
      <circle cx={168.4} cy={91.5} r={9} fill="#0c0d10" stroke="#3a3d4c" />
      <rect x={303.5} y={148} width={6} height={12} rx={3} fill="#0c0d10" />
      <rect x={kBarX - 8.3} y={kBarTop - 1.2} width={16.6} height={82} fill="#08090b" />
      <rect x={kBarX - 7} y={kBarTop + 64.8} width={14} height={14.8} fill={kRedAccent} />
      <Screws
        at={[
          [146, 47],
          [242, 73],
          [65, 202],
          [180, 202]
        ]}
      />
      <circle {...kPlate} cx={65} cy={632} r={26} />
      <Wordmark x={69} y={584} />
    </>
  ),
  lights: barLights(kBarX, kBarTop, 4)
};
