type Art = "contrato" | "calendario" | "busca";

/** Tela vazia: um desenho, o que falta e o próximo passo. */
export function EmptyState({ art, title, children }: { art: Art; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-5 rounded-xl bg-card p-6 sm:p-8">
      <svg viewBox="0 0 160 120" aria-hidden="true" className="w-36 shrink-0 sm:w-44">
        {arts[art]}
      </svg>
      <div className="grid min-w-0 flex-1 basis-64 justify-items-start gap-3">
        <p className="text-xl font-semibold tracking-tight">{title}</p>
        {children}
      </div>
    </div>
  );
}

const line = "stroke-current text-border";
const arts: Record<Art, React.ReactNode> = {
  // Folha com a faixa do prazo e a assinatura que falta.
  contrato: (
    <>
      <rect x="6" y="20" width="148" height="90" rx="10" className="fill-mint" />
      <g className="empty-sheet">
        <path d="M48 6h48l20 20v82a6 6 0 0 1-6 6H48a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6Z" className="fill-card stroke-current text-input" strokeWidth="2" />
        <path d="M96 6v14a6 6 0 0 0 6 6h14" className="fill-none stroke-current text-input" strokeWidth="2" />
        <path d="M54 26h26M54 38h48M54 48h40" className={line} strokeWidth="4" strokeLinecap="round" />
        <rect x="54" y="60" width="36" height="9" rx="2" className="fill-leaf" />
        <rect x="90" y="60" width="14" height="9" rx="2" className="fill-highlight" />
      </g>
      <path d="M54 96c6-14 10-10 8-2s6 4 9-2 5 2 9 2 6-3 10-3" pathLength="1" strokeDasharray="1" className="empty-draw fill-none stroke-current text-primary" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  // Mês sem nada pendente, com um dia marcado.
  calendario: (
    <>
      <rect x="6" y="20" width="148" height="90" rx="10" className="fill-mint" />
      <g className="empty-sheet">
        <rect x="36" y="14" width="88" height="96" rx="8" className="fill-card stroke-current text-input" strokeWidth="2" />
        <path d="M36 22a8 8 0 0 1 8-8h72a8 8 0 0 1 8 8v14H36Z" className="fill-primary" />
        {[0, 1, 2].flatMap((row) => [0, 1, 2, 3].map((column) => (
          <rect key={`${row}-${column}`} x={47 + column * 18} y={46 + row * 19} width="12" height="12" rx="3" className="fill-secondary" />
        )))}
      </g>
      <circle cx="89" cy="71" r="12" pathLength="1" strokeDasharray="1" className="empty-draw fill-none stroke-current text-primary" strokeWidth="3" strokeLinecap="round" />
      <path d="m84 71 4 4 7-8" pathLength="1" strokeDasharray="1" className="empty-draw fill-none stroke-current text-primary" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  // Lista de contratos sob a lupa.
  busca: (
    <>
      <rect x="6" y="20" width="148" height="90" rx="10" className="fill-mint" />
      <g className="empty-sheet">
        {[32, 56, 80].map((y) => (
          <g key={y}>
            <rect x="26" y={y} width="88" height="18" rx="4" className="fill-card" />
            <path d={`M44 ${y + 9}h44`} className={line} strokeWidth="4" strokeLinecap="round" />
            <circle cx="35" cy={y + 9} r="4" className="fill-leaf" />
          </g>
        ))}
      </g>
      <path d="m121 85 16 17" className="stroke-current text-primary" strokeWidth="7" strokeLinecap="round" />
      <circle cx="108" cy="70" r="20" className="fill-card/70 stroke-current text-primary" strokeWidth="5" />
    </>
  ),
};
