import { monthOf, type Month } from "@vigente/backend/domain/costs";
import { todayInSaoPaulo } from "@vigente/backend/domain/dates";
import { cn } from "@/lib/utils";

const short = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });
const long = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
const toDate = (month: Month) => new Date(`${month}-01T00:00:00Z`);

/** Topo redondo do eixo: 1, 2, 4, 6, 8 ou 10 vezes uma potência de dez, para a metade também ser redonda. */
function axisTop(max: number): number {
  const power = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 4, 6, 8, 10].find((option) => option * power >= max) ?? 10;
  return step * power;
}

type Props = {
  title: string;
  description: string;
  data: { month: Month; value: number }[];
  /** Texto completo do valor, para a dica e a tabela. */
  format: (value: number) => string;
  /** Texto curto, para o eixo. */
  formatAxis: (value: number) => string;
  /** Menor topo do eixo. Para contagens, evita "0,5 contrato". */
  minTop?: number;
  color?: string;
  /** Classe de altura da área das colunas. */
  height?: string;
};

/** Colunas por mês. Os mesmos números ficam na tabela, para teclado, leitor de tela e impressão. */
export function ColumnChart({ title, description, data, format, formatAxis, minTop = 1, color = "bg-primary", height = "h-44" }: Props) {
  const top = axisTop(Math.max(minTop, ...data.map((row) => row.value)));
  const current = monthOf(todayInSaoPaulo());
  return (
    <figure className="@container grid min-w-0 content-start gap-5">
      <figcaption>
        <h2 className="text-lg font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </figcaption>
      <div aria-hidden="true" className="grid grid-cols-[auto_1fr] gap-x-3 text-xs text-muted-foreground">
        <div className={cn("relative text-right tabular-nums", height)}>
          {/* Reserva a largura do maior rótulo. */}
          <span className="invisible">{formatAxis(top)}</span>
          {[top, top / 2, 0].map((tick) => (
            <span key={tick} className="absolute right-0 -translate-y-1/2 whitespace-nowrap" style={{ top: `${100 - (tick / top) * 100}%` }}>
              {formatAxis(tick)}
            </span>
          ))}
        </div>
        <div className={cn("relative", height)}>
          {[0, 50, 100].map((line) => (
            <span key={line} className="absolute inset-x-0 border-t border-current/20" style={{ top: `${line}%` }} />
          ))}
          <div className="absolute inset-0 grid auto-cols-fr grid-flow-col">
            {data.map(({ month, value }, i) => (
              <div key={month} className="group relative flex items-end justify-center px-px">
                <span
                  className={cn("bar-grow w-full max-w-6 origin-bottom rounded-t group-hover:opacity-75", color)}
                  style={{ height: `${(value / top) * 100}%`, animationDelay: `${i * 0.03}s` }}
                />
                <span
                  className={cn(
                    "pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-md bg-pine px-2.5 py-1.5 whitespace-nowrap text-white ring-1 ring-white/25 group-hover:block",
                    i < 3 ? "left-0" : i > data.length - 4 && "right-0",
                  )}
                >
                  <strong className="block text-sm font-semibold">{format(value)}</strong>
                  {long.format(toDate(month))}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className="col-start-2 grid auto-cols-fr grid-flow-col pt-2 text-center">
          {data.map(({ month }, i) => (
            <span key={month} className={cn(i % 2 !== 0 && "max-sm:invisible @max-[17.5rem]:invisible", month === current && "font-semibold text-foreground")}>
              {short.format(toDate(month)).replace(".", "")}
            </span>
          ))}
        </div>
      </div>
      <details className="text-sm">
        <summary className="w-fit cursor-pointer py-1 text-muted-foreground hover:text-foreground">Ver em tabela</summary>
        <table className="mt-2 w-full max-w-sm">
          <caption className="sr-only">{title}</caption>
          <tbody>
            {data.map(({ month, value }) => (
              <tr key={month} className="border-t border-current/20">
                <th scope="row" className="py-1.5 text-left font-normal">{long.format(toDate(month))}</th>
                <td className="py-1.5 text-right tabular-nums">{format(value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
