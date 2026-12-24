import type { Month } from "@vigente/backend/domain/costs";
import type { PlainDate } from "@vigente/backend/domain/dates";
import { monthWeeks } from "@vigente/backend/domain/month";
import type { AgendaEvent } from "@vigente/backend/server/agenda";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { dayName, dotColor, eventColor, eventInfo, monthTitle } from "./events";

const weekdays = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const SHOWN = 2;

type Props = { month: Month; today: PlainDate; selected: PlainDate | null; events: AgendaEvent[] };

/** Grade do mês. O dia inteiro é um link que filtra a lista ao lado; no celular, pontos no lugar dos nomes. */
export function Calendar({ month, today, selected, events }: Props) {
  const byDay = Map.groupBy(events, (event) => event.date);
  return (
    <table className="month-in w-full table-fixed border-separate border-spacing-1">
      <caption className="sr-only">{monthTitle(month)}</caption>
      <thead>
        <tr>
          {weekdays.map((name) => (
            <th key={name} scope="col" className="pb-1 text-xs font-medium text-muted-foreground sm:text-sm">
              <abbr title={name} className="no-underline">{name.slice(0, 3)}</abbr>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {monthWeeks(month).map((week, i) => (
          <tr key={i}>
            {week.map((date, weekday) => (date ? <Day key={date} date={date} today={today} selected={selected} events={byDay.get(date) ?? []} /> : <td key={weekday} />))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Day({ date, today, selected, events }: Omit<Props, "month" | "selected"> & { date: PlainDate; selected: PlainDate | null }) {
  const isToday = date === today;
  const count = events.length;
  const content = (
    <>
      <span
        className={cn(
          "grid size-7 place-items-center rounded-full text-sm tabular-nums max-sm:mx-auto",
          isToday ? "bg-pine font-semibold text-highlight dark:bg-highlight dark:text-pine" : count === 0 && "text-muted-foreground",
        )}
      >
        {Number(date.slice(8))}
      </span>
      {count > 0 && (
        <>
          <span aria-hidden="true" className="flex justify-center gap-1 sm:hidden">
            {events.slice(0, 3).map((event, i) => (
              <span key={i} className={cn("size-2 rounded-full", dotColor(event))} />
            ))}
          </span>
          <span aria-hidden="true" className="grid gap-1 max-sm:hidden">
            {events.slice(0, count > SHOWN + 1 ? SHOWN : SHOWN + 1).map((event) => (
              <span
                key={eventInfo(event).id}
                className={cn(count > 1 ? "truncate" : "line-clamp-2", "rounded px-1.5 py-0.5 text-xs font-medium transition-transform group-hover:translate-x-0.5", eventColor(event))}
              >
                {eventInfo(event).title}
              </span>
            ))}
            {count > SHOWN + 1 && <span className="px-1.5 text-xs font-medium text-muted-foreground">mais {count - SHOWN}</span>}
          </span>
        </>
      )}
    </>
  );
  const cell = "grid h-14 content-start gap-1 rounded-lg p-1 text-left sm:h-28 sm:p-1.5";
  return (
    <td aria-current={isToday ? "date" : undefined} className="p-0 align-top">
      {count > 0 ? (
        <Link
          href={`/agenda?dia=${date}`}
          scroll={false}
          aria-current={date === selected ? "true" : undefined}
          className={cn(
            cell,
            "group relative bg-secondary transition-colors outline-none hover:bg-mint focus-visible:ring-3 focus-visible:ring-ring aria-[current=true]:bg-mint aria-[current=true]:ring-2 aria-[current=true]:ring-primary",
          )}
        >
          <span className="sr-only">{`${dayName(date)}, ${count === 1 ? "1 data" : `${count} datas`}`}</span>
          <span aria-hidden="true" className="contents">{content}</span>
        </Link>
      ) : (
        <div className={cn(cell, "bg-muted/45")}>{content}</div>
      )}
    </td>
  );
}
