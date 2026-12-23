const stages = ["Recebido", "Em análise", "Aguardando aprovação", "Em conserto", "Pronto"];

const layer = (z: number, closed: number) =>
  ({ "--z": `${z}px`, "--closed": `${closed}px` }) as React.CSSProperties;

/** Celular que se abre enquanto a etiqueta da ordem avança. Só desenho: o texto está na etiqueta. */
export function HeroBench() {
  return (
    <div className="relative mx-auto h-[510px] w-full max-w-[540px] sm:h-[500px]">
      <div aria-hidden="true" className="absolute top-[42px] left-[50px] max-sm:scale-[0.82] sm:top-[120px] sm:left-[9%]">
        <div className="stack">
          <Back />
          <Board />
          <Battery />
          <Screen />
        </div>
      </div>
      <div className="slip absolute right-0 bottom-0 w-[214px] rounded-md px-5 pb-5 shadow-[0_18px_30px_-12px_oklch(0.15_0.04_200/0.7)] sm:w-[250px]">
        <p className="mt-1 font-heading text-xl font-bold">Ordem nº 104</p>
        <p className="font-medium">iPhone 12, tela trincada</p>
        <ol className="mt-3 grid gap-2 border-t border-dashed pt-3 text-sm">
          {stages.map((stage, i) => (
            <li key={stage} className="flex items-center gap-2.5" style={{ "--i": i } as React.CSSProperties}>
              <span className="stage-dot size-3 shrink-0 rounded-full border-2 border-primary" />
              <span className="stage-text font-medium">{stage}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

const box = { viewBox: "0 0 156 312" };

function Back() {
  return (
    <svg {...box} style={layer(-70, 0)}>
      <rect x="1" y="1" width="154" height="310" rx="24" fill="oklch(0.8 0.03 205)" />
      <rect x="6" y="6" width="144" height="300" rx="20" fill="oklch(0.72 0.035 205)" />
      <rect x="16" y="16" width="56" height="60" rx="16" fill="oklch(0.8 0.03 205)" />
      <circle cx="33" cy="33" r="10" fill="oklch(0.28 0.03 210)" />
      <circle cx="53" cy="57" r="10" fill="oklch(0.28 0.03 210)" />
    </svg>
  );
}

function Board() {
  return (
    <svg {...box} style={layer(0, 4)}>
      <rect x="4" y="4" width="148" height="304" rx="22" fill="oklch(0.24 0.03 215)" />
      <path d="M14 26q0-12 12-12h104q12 0 12 12v70h-56v26h-72z" fill="oklch(0.45 0.09 175)" />
      <g fill="oklch(0.26 0.03 215)">
        <rect x="26" y="28" width="38" height="34" rx="3" />
        <rect x="76" y="26" width="24" height="24" rx="3" />
        <rect x="108" y="58" width="22" height="26" rx="3" />
        <rect x="26" y="76" width="26" height="30" rx="3" />
      </g>
      <g fill="none" stroke="oklch(0.78 0.13 70)" strokeWidth="1.6">
        <path d="M64 38h12M64 46h8v26h36M100 34h20v24M52 88h14v18M39 62v14" />
      </g>
      <rect x="14" y="270" width="128" height="24" rx="5" fill="oklch(0.45 0.09 175)" />
      <rect x="60" y="284" width="36" height="14" rx="4" fill="oklch(0.78 0.13 70)" />
    </svg>
  );
}

function Battery() {
  return (
    <svg {...box} style={layer(70, 8)}>
      <rect x="22" y="128" width="112" height="132" rx="9" fill="oklch(0.86 0.12 85)" />
      <rect x="22" y="128" width="112" height="22" rx="9" fill="oklch(0.33 0.05 70)" />
      <rect x="34" y="166" width="62" height="7" rx="3" fill="oklch(0.5 0.08 75)" />
      <rect x="34" y="181" width="84" height="5" rx="2.5" fill="oklch(0.62 0.1 78)" />
      <rect x="34" y="192" width="74" height="5" rx="2.5" fill="oklch(0.62 0.1 78)" />
      <path d="M78 128v-16h22" fill="none" stroke="oklch(0.33 0.05 70)" strokeWidth="7" />
    </svg>
  );
}

function Screen() {
  return (
    <svg {...box} style={layer(140, 12)}>
      <rect x="1" y="1" width="154" height="310" rx="24" fill="oklch(0.2 0.025 215)" />
      <rect x="8" y="8" width="140" height="296" rx="18" fill="oklch(0.29 0.04 210)" />
      <g className="lit">
        <rect x="8" y="8" width="140" height="296" rx="18" fill="oklch(0.95 0.02 200)" />
        <circle cx="78" cy="132" r="32" fill="oklch(0.43 0.075 200)" />
        <path d="m63 133 11 11 20-23" fill="none" stroke="white" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="38" y="184" width="80" height="9" rx="4.5" fill="oklch(0.43 0.075 200)" />
        <rect x="50" y="202" width="56" height="7" rx="3.5" fill="oklch(0.75 0.03 200)" />
      </g>
      <rect x="54" y="15" width="48" height="13" rx="6.5" fill="oklch(0.2 0.025 215)" />
      <g className="crack" fill="none" stroke="oklch(0.92 0.02 200)" strokeWidth="1.8">
        <path d="M148 60 108 92 84 84 44 122 8 118M108 92l6 48-30 40 10 52-22 72M84 84 72 48 82 8M114 140l34 22M84 180l-40 14-36 40M108 92l16-44" />
      </g>
    </svg>
  );
}
