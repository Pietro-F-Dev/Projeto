export type SceneName = "tela" | "bateria" | "conector" | "limpeza";

const ink = "oklch(0.24 0.03 215)";
const shell = "oklch(0.78 0.03 205)";
const board = "oklch(0.45 0.09 175)";
const copper = "oklch(0.78 0.13 70)";
const amber = "oklch(0.86 0.12 85)";
const light = "oklch(0.95 0.02 200)";
const teal = "oklch(0.55 0.09 200)";

/** Desenhos decorativos: a descrição de cada serviço está no texto ao lado. */
export function RepairScene({ name }: { name: SceneName }) {
  return (
    <svg viewBox="0 0 440 340" aria-hidden="true" className="h-auto w-full">
      {name === "tela" && <ScreenScene />}
      {name === "bateria" && <BatteryScene />}
      {name === "conector" && <PortScene />}
      {name === "limpeza" && <CleaningScene />}
    </svg>
  );
}

function PhoneBase({ children }: { children?: React.ReactNode }) {
  return (
    <>
      <rect x="145" y="20" width="150" height="300" rx="24" fill={shell} />
      <rect x="152" y="27" width="136" height="286" rx="18" fill={ink} />
      <path d="M162 48q0-11 11-11h94q11 0 11 11v52h-116z" fill={board} />
      <g fill={ink}>
        <rect x="174" y="50" width="32" height="28" rx="3" />
        <rect x="218" y="48" width="20" height="20" rx="3" />
        <rect x="248" y="62" width="18" height="24" rx="3" />
      </g>
      <path d="M206 60h12M206 70h6v18h36M238 54h20v8" fill="none" stroke={copper} strokeWidth="1.6" />
      <rect x="162" y="278" width="116" height="24" rx="5" fill={board} />
      <rect x="202" y="290" width="36" height="15" rx="4" fill={copper} />
      {children}
    </>
  );
}

function BatteryShape({ level }: { level: "low" | "full" }) {
  return (
    <>
      <rect x="170" y="112" width="100" height="154" rx="9" fill={amber} />
      <rect x="182" y="126" width="76" height="126" rx="5" fill="oklch(0.96 0.04 85)" />
      {level === "low" ? (
        <rect x="182" y="234" width="76" height="18" rx="5" fill="oklch(0.6 0.2 30)" />
      ) : (
        <rect className="fill-up" x="182" y="126" width="76" height="126" rx="5" fill={teal} />
      )}
    </>
  );
}

function Glass({ broken }: { broken?: boolean }) {
  return (
    <>
      <rect x="145" y="20" width="150" height="300" rx="24" fill={ink} />
      <rect x="152" y="27" width="136" height="286" rx="18" fill="oklch(0.31 0.04 210)" />
      {broken ? (
        <path
          d="M288 78 250 108 226 100 188 136 152 132M250 108l6 46-28 38 10 50-22 71M226 100 214 66l10-39M256 154l32 20M228 192l-38 14-38 38"
          fill="none"
          stroke={light}
          strokeWidth="2"
        />
      ) : (
        <g className="turn-on">
          <rect x="152" y="27" width="136" height="286" rx="18" fill={light} />
          <rect x="172" y="70" width="96" height="60" rx="8" fill={teal} />
          <rect x="172" y="144" width="96" height="10" rx="5" fill={shell} />
          <rect x="172" y="164" width="70" height="10" rx="5" fill={shell} />
          <rect x="172" y="262" width="96" height="26" rx="8" fill={copper} />
        </g>
      )}
    </>
  );
}

function ScreenScene() {
  return (
    <>
      <PhoneBase>
        <BatteryShape level="low" />
      </PhoneBase>
      <g className="new-part">
        <Glass />
      </g>
      <g className="old-part">
        <Glass broken />
      </g>
    </>
  );
}

function BatteryScene() {
  return (
    <PhoneBase>
      <g className="new-part">
        <BatteryShape level="full" />
      </g>
      <g className="old-part">
        <BatteryShape level="low" />
      </g>
    </PhoneBase>
  );
}

/** Parte de baixo do aparelho, ampliada. */
function PortScene() {
  return (
    <>
      <path d="M70 0h300v170q0 44-44 44H114q-44 0-44-44z" fill={shell} />
      <path d="M84 0h272v164q0 36-36 36H120q-36 0-36-36z" fill={ink} />
      <rect x="150" y="0" width="140" height="86" rx="8" fill={amber} />
      <rect x="166" y="0" width="108" height="74" fill="oklch(0.96 0.04 85)" />
      <rect className="fill-up" x="166" y="0" width="108" height="74" fill={teal} />
      <rect x="104" y="112" width="232" height="70" rx="9" fill={board} />
      <g fill={ink}>
        <rect x="120" y="126" width="30" height="24" rx="3" />
        <rect x="296" y="126" width="26" height="30" rx="3" />
      </g>
      <path d="M150 138h36M254 138h42M220 112V86M136 150v18h50" fill="none" stroke={copper} strokeWidth="2.4" />
      <g className="new-part">
        <rect x="180" y="150" width="80" height="62" rx="9" fill={copper} />
        <rect x="190" y="186" width="60" height="26" rx="8" fill={ink} />
      </g>
      <g className="old-part">
        <rect x="180" y="150" width="80" height="62" rx="9" fill="oklch(0.55 0.05 60)" />
        <rect x="190" y="186" width="60" height="26" rx="8" fill={ink} />
        <path d="M184 160q12 8 6 20M252 156q-10 12 2 22M210 156q8 6 18 0" fill="none" stroke="oklch(0.75 0.1 165)" strokeWidth="5" strokeLinecap="round" />
      </g>
      <g className="plug">
        <rect x="196" y="196" width="48" height="30" rx="7" fill={light} />
        <rect x="184" y="218" width="72" height="66" rx="12" fill="oklch(0.88 0.02 205)" />
        <rect x="211" y="284" width="18" height="70" fill="oklch(0.88 0.02 205)" />
      </g>
    </>
  );
}

const dust = [
  [112, 150, -70, -60], [134, 122, -30, -90], [150, 176, -90, 20], [98, 176, -80, 40], [128, 192, -40, 80],
  [298, 148, 70, -70], [322, 124, 60, -80], [336, 176, 90, 10], [290, 182, 30, 90], [316, 196, 70, 70],
  [208, 110, -10, -90], [232, 128, 20, -100],
];

function Fan({ x }: { x: number }) {
  return (
    <>
      <circle cx={x} cy="158" r="50" fill={ink} />
      <g className="fan">
        {/* O círculo invisível mantém o centro do giro no lugar certo. */}
        <circle cx={x} cy="158" r="46" fill="transparent" />
        {Array.from({ length: 9 }, (_, i) => (
          <path
            key={i}
            d={`M${x} 158q8-26 26-34`}
            transform={`rotate(${i * 40} ${x} 158)`}
            fill="none"
            stroke={shell}
            strokeWidth="7"
            strokeLinecap="round"
          />
        ))}
        <circle cx={x} cy="158" r="13" fill={teal} />
      </g>
    </>
  );
}

function CleaningScene() {
  return (
    <>
      <rect x="40" y="50" width="360" height="240" rx="18" fill={shell} />
      <rect x="50" y="60" width="340" height="220" rx="12" fill="oklch(0.36 0.04 210)" />
      <rect x="62" y="78" width="316" height="122" rx="8" fill={board} />
      <path d="M124 130h192M124 142h192" fill="none" stroke={copper} strokeWidth="8" />
      <rect x="196" y="112" width="48" height="48" rx="4" fill={copper} />
      <Fan x={124} />
      <Fan x={316} />
      <rect x="74" y="216" width="292" height="50" rx="7" fill={amber} />
      <rect x="90" y="232" width="110" height="7" rx="3.5" fill="oklch(0.5 0.08 75)" />
      <rect x="90" y="246" width="160" height="5" rx="2.5" fill="oklch(0.62 0.1 78)" />
      <g fill="oklch(0.82 0.03 90)">
        {dust.map(([cx, cy, dx, dy], i) => (
          <circle
            key={i}
            className="dust"
            cx={cx}
            cy={cy}
            r={8 + (i % 3) * 3}
            style={{ "--i": i, "--dx": `${dx}px`, "--dy": `${dy}px` } as React.CSSProperties}
          />
        ))}
      </g>
    </>
  );
}
