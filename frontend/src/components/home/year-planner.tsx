import { cn } from "@/lib/utils";

const months = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];

/** Onde a linha de hoje termina, em % do ano. */
const TODAY = 58;
const SWEEP_SECONDS = 6;

type Row = { name: string; start: number; limit: number; end: number; flag?: string; done?: boolean };

const rows: Row[] = [
  { name: "Seguro da loja", start: 0, limit: 17, end: 25, flag: "Renegociado em fevereiro", done: true },
  { name: "Internet", start: 0, limit: 41, end: 50, flag: "Encerrado em maio", done: true },
  { name: "Aluguel", start: 0, limit: 63, end: 88, flag: "Decidir até 18 de agosto" },
  { name: "Sistema de caixa", start: 8, limit: 80, end: 90 },
  { name: "Contabilidade", start: 21, limit: 87, end: 100 },
];

/** Ano fictício. A animação passa uma vez; parada, a imagem já está completa. */
export function YearPlanner() {
  return (
    <figure className="rounded-md border bg-card p-4 sm:p-6">
      <div aria-hidden="true" className="relative">
        <div className="mb-3 grid grid-cols-12 text-sm text-muted-foreground sm:ml-44">
          {months.map((month, i) => (
            <span key={month} className={cn("border-l pl-1.5", i % 3 !== 0 && "max-sm:text-transparent")}>
              {month}
            </span>
          ))}
        </div>
        <div className="grid gap-2.5">
          {rows.map((row) => (
            <div key={row.name} className="grid gap-1 sm:grid-cols-[11rem_1fr] sm:items-center sm:gap-0">
              <span className="font-semibold">{row.name}</span>
              <div className="relative h-11 bg-muted sm:h-12">
                <span
                  className="absolute inset-y-0 bg-primary"
                  style={{ left: `${row.start}%`, width: `${row.limit - row.start}%` }}
                />
                <span
                  className="absolute inset-y-0 bg-accent"
                  style={{ left: `${row.limit}%`, width: `${row.end - row.limit}%` }}
                />
                {row.flag && (
                  <span
                    className={cn(
                      "planner-flag absolute top-1/2 z-10 -translate-y-1/2 rounded-sm px-2 py-1 text-sm font-semibold whitespace-nowrap",
                      row.done ? "border bg-card" : "bg-foreground text-accent",
                    )}
                    style={{
                      ...(row.limit > 50 ? { right: `${101 - row.limit}%` } : { left: `${row.limit + 1}%` }),
                      animationDelay: `${(Math.max(0, row.limit - 8) / TODAY) * SWEEP_SECONDS}s`,
                    }}
                  >
                    {row.flag}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-y-0 right-0 left-0 sm:left-44">
          <span
            className="planner-today absolute inset-y-0 w-0.5 bg-destructive"
            style={{ left: `${TODAY}%`, animationDuration: `${SWEEP_SECONDS}s` }}
          >
            <span className="absolute -top-1 left-0 rounded-r-sm bg-destructive px-2 py-0.5 text-sm font-semibold text-white">
              hoje
            </span>
          </span>
        </div>
      </div>
      <figcaption className="mt-5 flex flex-wrap gap-x-6 gap-y-1">
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="size-4 bg-primary" /> Ainda dá para decidir
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="size-4 bg-accent" /> Tarde demais para avisar
        </span>
      </figcaption>
    </figure>
  );
}
