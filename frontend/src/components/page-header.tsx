import type { Situation } from "@vigente/backend/domain/contract";
import { Morph } from "./morph";
import { cn } from "@/lib/utils";

const base =
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-highlight [&_svg]:size-4.5";
/** Botões sobre a faixa escura. O amarelo fica para a ação principal da página. */
export const onPineButton = cn(base, "border border-white/30 text-white hover:bg-white/10");
export const highlightButton = cn(base, "bg-highlight px-5 text-pine hover:bg-highlight/85");

/** O tom vale também para o menu, que emenda na faixa: veja `html:has(.band-…)` no globals.css. */
const bands: Partial<Record<Situation, string>> = {
  DECIDIR: "band-soon",
  PRAZO_PERDIDO: "band-late",
  VENCIDO: "band-late",
  ENCERRANDO: "band-closed",
  ENCERRADO: "band-closed",
};

type Props = {
  title: string;
  /** Nome da passagem animada do título entre páginas. */
  morph?: string;
  situation?: Situation;
  intro?: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
};

/** Faixa que abre toda página interna e emenda no menu. */
export function PageHeader({ title, morph, situation, intro, actions, children }: Props) {
  const heading = <h1 className="w-fit text-3xl font-semibold tracking-tight wrap-anywhere">{title}</h1>;
  return (
    <div className={cn("on-pine full-bleed -mt-8 grid grid-cols-1 gap-7 bg-pine pt-7 pb-9", situation && bands[situation])}>
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <div className="grid min-w-0 gap-1.5">
          {morph ? <Morph name={morph}>{heading}</Morph> : heading}
          {intro && <p className="max-w-[62ch] text-muted-foreground">{intro}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3 print:hidden">{actions}</div>}
      </div>
      {children}
    </div>
  );
}
