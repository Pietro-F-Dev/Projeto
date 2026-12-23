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
    <div className="rounded-md border bg-card p-4 sm:p-5">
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
      <ul aria-label="Próximos 12 meses" className="grid gap-3 md:gap-2">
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
                <span className="truncate pr-4 font-medium">
                  {contract.title}
                  <span className="sr-only">. {deadlineText(contract)}</span>
                </span>
                <span aria-hidden="true" className="relative block h-7 rounded-xs bg-muted">
                  <span
                    className={cn("absolute inset-y-0 rounded-l-xs", closing ? "bg-input" : "bg-primary")}
                    style={{ left: `${from}%`, width: `${limit - from}%` }}
                  />
                  <span
                    className={cn("absolute inset-y-0 rounded-r-xs", closing ? "bg-input" : "bg-accent")}
                    style={{ left: `${limit}%`, width: `${to - limit}%` }}
                  />
                  <span className="absolute inset-y-[-5px] w-0.5 bg-foreground" style={{ left: `${position(today)}%` }} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
        <Key className="bg-primary">Ainda dá para decidir</Key>
        <Key className="bg-accent">Tarde demais para avisar</Key>
        <Key className="bg-input">A encerrar</Key>
        <Key className="w-0.5 bg-foreground">Hoje, {formatPlainDate(today)}</Key>
      </p>
    </div>
  );
}

function Key({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden="true" className={cn("h-4 w-4 rounded-xs", className)} />
      {children}
    </span>
  );
}
