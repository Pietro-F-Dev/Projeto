import Link from "next/link";

type Row = { key: string; label: string; value: number; text: string; href?: string; color?: string; icon?: React.ReactNode };

type Props = {
  title: string;
  description?: string;
  rows: Row[];
};

/** Barras horizontais. Cada valor já aparece escrito, então não precisa de dica nem de tabela. */
export function BarList({ title, description, rows }: Props) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <section className="grid min-w-0 content-start gap-5">
      <div>
        <h2 className="text-lg font-semibold">{title}</h2>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      <ul aria-label={title} className="grid gap-3.5">
        {rows.map(({ key, label, value, text, href, icon, color = "bg-primary" }, i) => (
          <li key={key} className="grid gap-1.5">
            <span className={`flex justify-between gap-4 text-sm ${icon ? "items-center" : "items-baseline"}`}>
              {href ? (
                <Link href={href} className="underline-offset-4 hover:underline">{label}</Link>
              ) : (
                <span className="flex min-w-0 items-center gap-2 wrap-anywhere">{icon}{label}</span>
              )}
              <span className="font-medium whitespace-nowrap tabular-nums">{text}</span>
            </span>
            <span aria-hidden="true" className="h-2.5 overflow-hidden rounded-r bg-foreground/12">
              <span className={`bar-grow-x block h-full origin-left rounded-r ${color}`} style={{ width: `${(value / max) * 100}%`, animationDelay: `${i * 0.05}s` }} />
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
