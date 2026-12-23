/** Onde a linha de hoje para, em % do ano. */
const TODAY = 58;

const rows = [
  { name: "Internet", limit: 41, end: 50 },
  { name: "Aluguel", limit: 63, end: 88, flag: "Decida até 18 de agosto" },
  { name: "Seguro", limit: 80, end: 92 },
];

/** Ano fictício. A linha de hoje avança uma vez; parada, a imagem já está completa. */
export function YearPlanner() {
  return (
    <figure className="grid gap-6">
      <div aria-hidden="true" className="relative grid gap-5 pt-9">
        {rows.map((row) => (
          <div key={row.name} className="grid gap-1.5 sm:grid-cols-[6rem_1fr] sm:items-center">
            <span>{row.name}</span>
            <div className="relative h-3 bg-muted">
              <span className="absolute inset-y-0 left-0 bg-primary" style={{ width: `${row.limit}%` }} />
              <span className="absolute inset-y-0 bg-warning" style={{ left: `${row.limit}%`, width: `${row.end - row.limit}%` }} />
              {row.flag && (
                <span
                  className="planner-flag absolute bottom-full z-10 mb-1 bg-background max-sm:pl-1.5 text-sm font-semibold whitespace-nowrap max-sm:right-0 sm:left-(--limit)"
                  style={{ "--limit": `${row.limit}%` } as React.CSSProperties}
                >
                  {row.flag}
                </span>
              )}
            </div>
          </div>
        ))}
        <div className="pointer-events-none absolute inset-y-0 right-0 left-0 sm:left-[6rem]">
          <span className="planner-today absolute inset-y-0 border-l border-foreground" style={{ left: `${TODAY}%` }}>
            <span className="absolute top-0 left-2 text-sm">hoje</span>
          </span>
        </div>
      </div>
      <figcaption className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="size-2.5 rounded-full bg-primary" /> Ainda dá para decidir
        </span>
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="size-2.5 rounded-full bg-warning" /> Tarde demais para avisar
        </span>
      </figcaption>
    </figure>
  );
}
