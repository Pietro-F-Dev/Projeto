import { cn } from "@/lib/utils";
import { InView } from "./in-view";

const delay = (seconds: number) => ({ animationDelay: `${seconds}s` });
const picture = "h-60 overflow-hidden rounded-lg bg-card p-5 shadow-[0_1px_2px_rgb(0_0_0/0.06)]";

/** Três passos de verdade, na ordem em que acontecem. */
export function Steps() {
  return (
    <InView className="grid grid-cols-1 gap-8 md:grid-cols-3">
      <Step number={1} title="Cadastre o contrato" text="Fornecedor, fim e quantos dias antes ele pede aviso. Leva um minuto.">
        <div className={cn(picture, "grid content-start gap-3 text-sm")}>
          {[["Fornecedor", "Imobiliária São Bento"], ["Fim", "31/12/2027"], ["Dias de aviso", "60"]].map(([label, value], i) => (
            <div key={label} className="grid gap-1">
              <span className="text-muted-foreground">{label}</span>
              <span className="rounded-md border border-input px-3 py-1.5">
                <span className="step-type inline-block" style={delay(0.2 + i * 0.6)}>{value}</span>
              </span>
            </div>
          ))}
        </div>
      </Step>
      <Step number={2} title="Veja a data limite" text="O sistema marca no calendário o último dia para avisar, não o do vencimento.">
        <div className={picture}>
          <p className="font-semibold">novembro de 2027</p>
          <div className="mt-3 grid grid-cols-7 gap-y-1 text-center text-sm tabular-nums">
            {["d", "s", "t", "q", "q", "s", "s"].map((name, i) => (
              <span key={i} className="text-muted-foreground">{name}</span>
            ))}
            {/* 1º de novembro de 2027 é segunda-feira. */}
            <span />
            {Array.from({ length: 30 }, (_, i) => (
              <span key={i} className={cn("relative py-0.5", i === 0 && "font-semibold")}>
                {i + 1}
                {i === 0 && (
                  <svg viewBox="0 0 40 40" className="absolute top-1/2 left-1/2 size-9 -translate-1/2 text-destructive">
                    <circle className="step-circle" style={delay(1.4)} cx="20" cy="20" r="16" fill="none" stroke="currentColor" strokeWidth="3" pathLength="1" strokeDasharray="1" transform="rotate(-80 20 20)" />
                  </svg>
                )}
              </span>
            ))}
          </div>
        </div>
      </Step>
      <Step number={3} title="Decida e registre" text="Renove, renegocie ou encerre. Fica guardado quem decidiu, quando e por quê.">
        <div className={cn(picture, "grid content-start gap-4 text-sm")}>
          <div className="flex flex-wrap gap-2 font-medium">
            <span className="rounded-md border border-input px-3 py-2">Renovar</span>
            <span className="relative overflow-hidden rounded-md border border-primary px-3 py-2">
              Renegociar
              <span className="step-pick absolute inset-0 grid place-items-center bg-primary text-primary-foreground" style={delay(2.2)}>Renegociar</span>
            </span>
            <span className="rounded-md border border-input px-3 py-2">Encerrar</span>
          </div>
          <div className="step-rise border-l-2 border-primary pl-3" style={delay(2.7)}>
            <p className="font-semibold">Renegociação iniciada</p>
            <p>Pedir reajuste menor: o ponto ao lado está vazio.</p>
            <p className="text-muted-foreground">Helena Prado, 12/10/2027</p>
          </div>
        </div>
      </Step>
    </InView>
  );
}

function Step({ number, title, text, children }: { number: number; title: string; text: string; children: React.ReactNode }) {
  return (
    <article className="grid content-start gap-5">
      <div aria-hidden="true">{children}</div>
      <div className="grid grid-cols-[auto_1fr] gap-x-3">
        <span className="grid size-7 place-items-center rounded-full bg-pine text-sm font-semibold text-white">{number}</span>
        <h3 className="text-lg font-semibold">{title}</h3>
        <p className="col-start-2 text-muted-foreground">{text}</p>
      </div>
    </article>
  );
}
