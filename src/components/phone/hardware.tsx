/** Parts shared by the phone drawings. */
import { arc, kPlate, kRaisedPlate, type PhoneBackDrawing } from './shapes';

export function Lens({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} fill="url(#phone-lens)" stroke="#3a3d4c" strokeWidth={1.6} />
      <circle cx={x} cy={y} r={r * 0.42} fill="#050608" stroke="#252836" />
      <circle cx={x - r * 0.15} cy={y - r * 0.15} r={r * 0.11} fill="rgb(170 195 255 / 0.4)" />
    </>
  );
}

type Box = { x: number; y: number; width: number; height: number };

/** The raised pill around the lenses of Phone (2a) and (3a). */
export const CameraIsland = (props: Box) => (
  <rect {...props} rx={props.height / 2} fill="#24262f" stroke="#444857" strokeWidth={1.6} />
);

/** Thin gaps between the plates. */
export const Seams = ({ d }: { d: string }) => <path d={d} stroke="#2c303a" strokeWidth={1.2} />;

/** Dark slits in a plate. */
export const Slits = ({ d }: { d: string }) => (
  <path d={d} stroke="#0c0d10" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
);

export function Screws({ at }: { at: [x: number, y: number][] }) {
  // A round line without length is a dot.
  const d = at.map(([x, y]) => `M ${x} ${y} h 0.01`).join('');
  return (
    <g strokeLinecap="round">
      <path d={d} stroke="#2b2e39" strokeWidth={10.5} />
      <path d={d} stroke="#15161b" strokeWidth={5} />
    </g>
  );
}

export const Wordmark = ({ x = 51, y = 628 }) => (
  <text
    transform={`translate(${x} ${y}) rotate(-90)`}
    className="font-mono font-semibold"
    fontSize={9}
    letterSpacing={2.6}
    fill="rgb(255 255 255 / 0.28)"
  >
    NOTHING
  </text>
);

type CoilProps = { y: number; left: number; right: number; r: number };

/** Wireless charging coil of Phone (1) and (2), on a round plate with flat sides. */
export function Coil({ y, left, right, r }: CoilProps) {
  const sideHeight = Math.sqrt(r ** 2 - ((right - left) / 2) ** 2);
  const [top, bottom] = [y - sideHeight, y + sideHeight];
  return (
    <>
      <path
        {...kPlate}
        d={`M ${left} ${top} A ${r} ${r} 0 0 1 ${right} ${top} V ${bottom} A ${r} ${r} 0 0 1 ${left} ${bottom} Z`}
      />
      {[122, 106, 90, 74, 58].map((radius) => (
        <path key={radius} d={arc(170, y, radius, 0, 359.9)} stroke="rgb(255 255 255 / 0.06)" />
      ))}
      <circle {...kRaisedPlate} cx={170} cy={y} r={42} />
    </>
  );
}

/** The flat cable at the lower left of Phone (1) and (2). */
export const Ribbon = () => (
  <>
    <path
      {...kRaisedPlate}
      d="M27 474L57 492Q65 499 65 512V592H69V570Q69 534 104 533H131Q108 548 108 572V634Q108 669 76 669H56Q27 669 27 640Z"
    />
    <Slits d="M66.5 500V618" />
  </>
);

/** Metal frame, side buttons and glass. */
function Body({ buttons }: Pick<PhoneBackDrawing, 'buttons'>) {
  const sides = [
    { x: 7, spans: buttons.left },
    { x: 328, spans: buttons.right }
  ];
  return (
    <>
      <g fill="#2a2a33">
        {sides.flatMap(({ x, spans }) =>
          spans.map(([y, height]) => (
            <rect key={`${x} ${y}`} x={x} y={y} width={5} height={height} rx={2} />
          ))
        )}
      </g>
      <rect
        x={11}
        y={14}
        width={318}
        height={672}
        rx={48}
        fill="#1c1d22"
        stroke="#363842"
        strokeWidth={2}
      />
      <rect x={25} y={28} width={290} height={643} rx={34} fill="#101114" />
    </>
  );
}

/** The phone without its lights. */
export const PhoneBack = ({ buttons, Hardware }: PhoneBackDrawing) => (
  <>
    <defs>
      <linearGradient id="phone-lens" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#222430" />
        <stop offset="50%" stopColor="#0a0b0e" />
        <stop offset="100%" stopColor="#191b24" />
      </linearGradient>
    </defs>
    <Body buttons={buttons} />
    <Hardware />
  </>
);
