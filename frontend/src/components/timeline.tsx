import { addDays, addMonths, daysBetween, formatPlainDate, type PlainDate } from "@vigente/backend/domain/dates";
import type { ContractRow } from "@vigente/backend/server/contract-search";
import Link from "next/link";
import { deadlineText } from "@/lib/deadline";
import { cn } from "@/lib/utils";

const monthName = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });

/** Doze meses a partir do mês atual. Verde: vigente. Amarelo: depois da data limite. */
export function Timeline({ contracts, today }: { contracts: ContractRow[]; today: PlainDate }) {
  const start = `${today.slice(0, 7)}-01`;
  const end = addMonths(start, 12);
  const total = daysBetween(start, end);
  const position = (date: PlainDate) => Math.min(100, Math.max(0, (daysBetween(start, date) / total) * 100));
  const months = Array.from({ length: 12 }, (_, i) => addMonths(start, i));

  return (
    <div>
      <div className="relative md:ml-60">
        <div aria-hidden="true" className="relative h-6 text-sm text-muted-foreground">
          {months.map((month, i) => (
            <span
              key={month}
              className={cn("absolute", i % 3 !== 0 && "max-md:hidden")}
              style={{ left: `${position(month)}%` }}
            >
              {monthName.format(new Date(`${month}T00:00:00Z`)).replace(".", "")}
            </span>
          ))}
        </div>
      </div>
      <ul aria-label="Próximos 12 meses" className="grid gap-3">
        {contracts.map((contract) => {
          const from = position(contract.startsOn);
          // O último dia também conta.
          const to = position(addDays(contract.endsOn, 1));
          const limit = Math.min(to, Math.max(from, position(addDays(contract.decideBy, 1))));
          const closing = contract.situation === "ENCERRANDO";
          return (
            <li key={contract.id}>
              <Link
                href={`/contratos/${contract.id}`}
                className="grid items-center gap-1 rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring md:grid-cols-[15rem_1fr] md:gap-0"
              >
                <span className="truncate pr-4 text-sm">
                  {contract.title}
                  <span className="sr-only">. {deadlineText(contract)}</span>
                </span>
                <span aria-hidden="true" className="relative block h-4 rounded-sm bg-muted">
                  <span
                    className={cn("absolute inset-y-0", closing ? "bg-input" : "bg-primary")}
                    style={{ left: `${from}%`, width: `${limit - from}%` }}
                  />
                  <span
                    className={cn("absolute inset-y-0", closing ? "bg-input" : "bg-warning")}
                    style={{ left: `${limit}%`, width: `${to - limit}%` }}
                  />
                  <span className="absolute inset-y-[-8px] w-px bg-foreground" style={{ left: `${position(today)}%` }} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-6 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
        <Key className="bg-primary">Ainda dá para decidir</Key>
        <Key className="bg-warning">Tarde demais para avisar</Key>
        <Key className="bg-input">A encerrar</Key>
        <Key className="h-3 w-px rounded-none bg-foreground">Hoje, {formatPlainDate(today)}</Key>
      </p>
    </div>
  );
}

function Key({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden="true" className={cn("size-2.5 rounded-full", className)} />
      {children}
    </span>
  );
}
