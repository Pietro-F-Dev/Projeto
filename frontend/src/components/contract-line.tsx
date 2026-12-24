import { addDays, daysBetween, formatPlainDate, type PlainDate } from "@vigente/backend/domain/dates";

type Props = {
  startsOn: PlainDate;
  decideBy: PlainDate;
  endsOn: PlainDate;
  today: PlainDate;
  /** Já decidido encerrar: não há mais prazo para avisar. */
  closing?: boolean;
};

/** O período em uma linha, para fundo escuro: verde até a data limite, listrado depois. */
export function ContractLine({ startsOn, decideBy, endsOn, today, closing = false }: Props) {
  const total = Math.max(1, daysBetween(startsOn, addDays(endsOn, 1)));
  const position = (date: PlainDate) => Math.min(100, Math.max(0, (daysBetween(startsOn, date) / total) * 100));
  const limit = position(addDays(decideBy, 1));
  const running = today >= startsOn && today <= endsOn;
  return (
    <div className="@container grid gap-4">
      <div aria-hidden="true" className="relative py-2">
        <div className="flex h-5 overflow-hidden rounded-md bg-white/10">
          <span className={`bar-grow-x h-full origin-left ${closing ? "bg-white/35" : "bg-leaf"}`} style={{ width: `${limit}%` }} />
          <span
            className={`bar-grow-x h-full origin-left ${closing ? "bg-white/35" : "board-hatch"}`}
            style={{ width: `${100 - limit}%`, animationDelay: "0.35s" }}
          />
        </div>
        {running && (
          <span className="line-today absolute inset-y-0 w-0.5 bg-white ring-2 ring-pine" style={{ left: `${position(today)}%` }}>
            <span className="absolute -top-1 -left-[5px] size-3 rounded-full bg-white ring-2 ring-pine" />
          </span>
        )}
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm @md:flex @md:justify-between [&_dt]:text-muted-foreground [&_dd]:font-medium [&_dd]:tabular-nums">
        <div><dt>Início</dt><dd>{formatPlainDate(startsOn)}</dd></div>
        {running && <div><dt>Hoje</dt><dd>{formatPlainDate(today)}</dd></div>}
        {!closing && <div><dt>Data limite</dt><dd className="text-highlight">{formatPlainDate(decideBy)}</dd></div>}
        <div><dt>Fim</dt><dd>{formatPlainDate(endsOn)}</dd></div>
      </dl>
    </div>
  );
}
