import Link from "next/link";

type Row = { key: string; label: string; value: number; text: string; href?: string; color?: string };

/** Barras horizontais. Cada valor já aparece escrito, então não precisa de dica nem de tabela. */
export function BarList({ title, description, rows }: { title: string; description?: string; rows: Row[] }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className="grid min-w-0 content-start gap-5">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      <ul aria-label={title} className="grid gap-3.5">
        {rows.map(({ key, label, value, text, href, color = "bg-primary" }) => (
          <li key={key} className="grid gap-1.5">
            <span className="flex items-baseline justify-between gap-4 text-sm">
              {href ? (
                <Link href={href} className="underline-offset-4 hover:underline">{label}</Link>
              ) : (
                <span className="min-w-0 wrap-anywhere">{label}</span>
              )}
              <span className="font-medium whitespace-nowrap tabular-nums">{text}</span>
            </span>
            <span aria-hidden="true" className="h-2.5 overflow-hidden rounded-r bg-pine/10">
              <span className={`block h-full rounded-r ${color}`} style={{ width: `${(value / max) * 100}%` }} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
