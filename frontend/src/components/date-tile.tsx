import type { Situation } from "@vigente/backend/domain/contract";
import type { PlainDate } from "@vigente/backend/domain/dates";
import { cn } from "@/lib/utils";

const monthName = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });

const late = { top: "bg-destructive text-white dark:text-pine", body: "bg-blush" };
const closed = { top: "bg-input text-pine dark:text-white", body: "bg-muted" };
const tones: Record<Situation, { top: string; body: string }> = {
  DECIDIR: { top: "bg-warning text-pine", body: "bg-lemon" },
  PRAZO_PERDIDO: late,
  VENCIDO: late,
  EM_DIA: { top: "bg-primary text-primary-foreground", body: "bg-mint" },
  ENCERRANDO: closed,
  ENCERRADO: closed,
};

type Props = { contract: { situation: Situation; decideBy: PlainDate; endsOn: PlainDate } };

/** Folhinha com a data que importa agora: a limite, ou o fim quando não há mais o que avisar. */
export function DateTile({ contract: { situation, decideBy, endsOn } }: Props) {
  const ended = situation === "VENCIDO" || situation === "ENCERRANDO" || situation === "ENCERRADO";
  const date = ended ? endsOn : decideBy;
  const { top, body } = tones[situation];
  return (
    // A frase ao lado já diz a data por extenso.
    <span aria-hidden="true" className={cn("tile-leaf block w-14 shrink-0 self-start md:self-center overflow-hidden rounded-lg text-center", body)}>
      <span className={cn("block py-0.5 text-xs font-semibold", top)}>
        {monthName.format(new Date(`${date}T00:00:00Z`)).replace(".", "")}
      </span>
      <span className="block py-1 text-2xl leading-8 font-semibold tracking-tight text-card-foreground tabular-nums">{Number(date.slice(8))}</span>
    </span>
  );
}
