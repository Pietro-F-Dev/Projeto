import { cn } from "@/lib/utils";

const base =
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg px-4 font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-3 focus-visible:ring-highlight [&_svg]:size-4.5";
/** Botões sobre a faixa escura. O amarelo fica para a ação principal da página. */
export const onPineButton = cn(base, "border border-white/30 text-white hover:bg-white/10");
export const highlightButton = cn(base, "bg-highlight px-5 text-pine hover:bg-highlight/85");

type Props = {
  title: string;
  intro?: string;
  actions?: React.ReactNode;
  children?: React.ReactNode;
};

/** Faixa que abre toda página interna e emenda no menu. */
export function PageHeader({ title, intro, actions, children }: Props) {
  return (
    <div className="on-pine full-bleed -mt-8 grid grid-cols-1 gap-7 bg-pine pt-7 pb-9">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <div className="grid min-w-0 gap-1.5">
          <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere">{title}</h1>
          {intro && <p className="max-w-[62ch] text-muted-foreground">{intro}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-3 print:hidden">{actions}</div>}
      </div>
      {children}
    </div>
  );
}
