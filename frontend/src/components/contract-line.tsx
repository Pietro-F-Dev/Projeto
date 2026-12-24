import { addDays, daysBetween, formatPlainDate, type PlainDate } from "@vigente/backend/domain/dates";
import { cn } from "@/lib/utils";

type Props = {
  startsOn: PlainDate;
  decideBy: PlainDate;
  endsOn: PlainDate;
  today: PlainDate;
  /** Já decidido encerrar: não há mais prazo para avisar. */
  closing?: boolean;
};

/** Espaço de uma data escrita, para as de baixo nunca se encostarem. */
const DATE = "6.25rem";

/** O período em uma linha, para fundo escuro: verde até a data limite, listrado depois. */
export function ContractLine({ startsOn, decideBy, endsOn, today, closing = false }: Props) {
  const total = Math.max(1, daysBetween(startsOn, addDays(endsOn, 1)));
  const position = (date: PlainDate) => Math.min(100, Math.max(0, (daysBetween(startsOn, date) / total) * 100));
  const limit = position(addDays(decideBy, 1));
  const now = position(today);
  const running = today >= startsOn && today <= endsOn;
  return (
    <div className="grid">
      {running && (
        // Em cima da faixa, no ponto de hoje, sem passar das bordas.
        <p className="mb-1.5 w-fit -translate-x-1/2 text-sm whitespace-nowrap tabular-nums" style={{ marginLeft: `clamp(4.25rem, ${now}%, calc(100% - 4.25rem))` }}>
          <span className="text-muted-foreground">Hoje,</span> <span className="font-medium">{formatPlainDate(today)}</span>
        </p>
      )}
      <div aria-hidden="true" className="relative py-2">
        {/* Um período novo refaz a faixa: ela cresce até o novo fim. */}
        <div key={`${startsOn}/${endsOn}`} className="relative flex h-6 overflow-hidden rounded-md bg-white/10">
          <span className="bar-grow-x h-full origin-left bg-leaf transition-[width] duration-700 ease-out" style={{ width: `${limit}%` }} />
          <span className="bar-grow-x board-hatch h-full flex-1 origin-left" style={{ animationDelay: "0.35s" }} />
          {/* Encerrar apaga a faixa, do começo ao fim. Desfazer a acende de volta. */}
          <span className={cn("absolute inset-0 origin-left bg-[oklch(0.62_0.012_160)] transition-transform duration-1000 ease-in-out motion-reduce:transition-none", !closing && "scale-x-0")} />
        </div>
        {running && (
          <span className="line-today absolute inset-y-0 w-0.5 bg-white ring-2 ring-pine" style={{ left: `${now}%` }}>
            <span className="absolute -top-1 -left-[5px] size-3 rounded-full bg-white ring-2 ring-pine" />
          </span>
        )}
      </div>
      <dl key={endsOn} className="number-in relative mt-1 flex h-11 justify-between text-sm [&_dd]:font-medium [&_dd]:tabular-nums [&_dt]:text-muted-foreground">
        <div data-line-date><dt>Início</dt><dd>{formatPlainDate(startsOn)}</dd></div>
        {!closing && (
          <div data-line-date className="absolute top-0 text-right" style={{ right: `clamp(${DATE}, ${100 - limit}%, calc(100% - 2 * ${DATE}))` }}>
            <dt>Data limite</dt>
            <dd className="text-highlight">{formatPlainDate(decideBy)}</dd>
          </div>
        )}
        <div data-line-date className="text-right"><dt>Fim</dt><dd>{formatPlainDate(endsOn)}</dd></div>
      </dl>
    </div>
  );
}
