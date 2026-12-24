import { addDays, addMonths, daysBetween, formatPlainDate, type PlainDate } from "@vigente/backend/domain/dates";
import type { ContractRow } from "@vigente/backend/server/contract-search";
import Link from "next/link";
import { deadlineText } from "@/lib/deadline";
import { cn } from "@/lib/utils";

/** Quantos aparecem no celular. */
export const TIMELINE_ON_PHONE = 5;

const monthName = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });

/** Doze meses a partir do mês atual, para fundo escuro. Verde: vigente. Listrado: depois da data limite. */
export function Timeline({ contracts, today }: { contracts: ContractRow[]; today: PlainDate }) {
  const start = `${today.slice(0, 7)}-01`;
  const end = addMonths(start, 12);
  const total = daysBetween(start, end);
  const position = (date: PlainDate) => Math.min(100, Math.max(0, (daysBetween(start, date) / total) * 100));
  const months = Array.from({ length: 12 }, (_, i) => addMonths(start, i));

  return (
    <div className="relative">
      <div className="md:ml-48">
        <div aria-hidden="true" className="relative h-7 text-xs text-muted-foreground">
          {months.map((month, i) => (
            <span
              key={month}
              className={cn("absolute border-l border-white/20 pb-2 pl-1.5", i % 3 !== 0 && "max-md:hidden")}
              style={{ left: `${position(month)}%` }}
            >
              {monthName.format(new Date(`${month}T00:00:00Z`)).replace(".", "")}
            </span>
          ))}
        </div>
      </div>
      <div className="relative">
      <div aria-hidden="true" className="pointer-events-none absolute -inset-y-2 right-0 left-0 z-10 md:left-48">
        <span className="absolute inset-y-0 w-0.5 md:bg-highlight" style={{ left: `${position(today)}%` }}>
          <span className="absolute -top-1 -left-[5px] size-3 rounded-full bg-highlight" />
        </span>
      </div>
      <ul aria-label="Próximos 12 meses" className="relative grid gap-2.5 max-md:gap-4">
        {contracts.map((contract, i) => {
          const delay = { animationDelay: `${i * 0.05}s` };
          const from = position(contract.startsOn);
          // O último dia também conta.
          const to = position(addDays(contract.endsOn, 1));
          const limit = Math.min(to, Math.max(from, position(addDays(contract.decideBy, 1))));
          const closing = contract.situation === "ENCERRANDO";
          return (
            <li key={contract.id} className={cn(i >= TIMELINE_ON_PHONE && "max-md:hidden")}>
              <Link
                href={`/contratos/${contract.id}`}
                className="grid grid-cols-[1fr_auto] items-baseline gap-1.5 rounded-sm outline-none focus-visible:ring-3 hover:underline focus-visible:ring-highlight md:grid-cols-[12rem_1fr] md:items-center md:gap-0"
              >
                <span className="truncate pr-4 text-sm">
                  {contract.title}
                  <span className="sr-only">. {deadlineText(contract)}</span>
                </span>
                <span aria-hidden="true" className="text-xs text-muted-foreground tabular-nums md:hidden">até {formatPlainDate(contract.endsOn)}</span>
                <span aria-hidden="true" className="relative block h-6 overflow-hidden rounded-md bg-white/10 max-md:col-span-2 max-md:h-3">
                  <span
                    className={cn("bar-grow-x absolute inset-y-0 origin-left rounded-l-md", closing ? "bg-white/35" : "bg-leaf")}
                    style={{ left: `${from}%`, width: `${limit - from}%`, ...delay }}
                  />
                  <span
                    className={cn("bar-grow-x absolute inset-y-0 origin-left rounded-r-md", closing ? "bg-white/35" : "board-hatch")}
                    style={{ left: `${limit}%`, width: `${to - limit}%`, ...delay }}
                  />
                  {/* No celular o nome fica em cima da barra, e a linha contínua o cortaria. */}
                  <span className="absolute inset-y-0 w-0.5 bg-highlight ring-1 ring-pine md:hidden" style={{ left: `${position(today)}%` }} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      </div>
      <p className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
        <Key className="bg-leaf">Ainda dá para decidir</Key>
        <Key className="board-hatch">Tarde demais para avisar</Key>
        <Key className="bg-white/35">A encerrar</Key>
        <Key className="h-3 w-0.5 bg-highlight">Hoje, {formatPlainDate(today)}</Key>
      </p>
    </div>
  );
}

function Key({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden="true" className={cn("size-3 rounded-sm", className)} />
      {children}
    </span>
  );
}
