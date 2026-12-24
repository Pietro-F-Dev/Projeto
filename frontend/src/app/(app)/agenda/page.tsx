import { addMonths, formatPlainDate, parsePlainDate, todayInSaoPaulo } from "@vigente/backend/domain/dates";
import { parseMonth } from "@vigente/backend/domain/month";
import { getMonthAgenda, type AgendaEvent } from "@vigente/backend/server/agenda";
import { CalendarSync, ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { onPineButton, PageHeader } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { requireActor } from "@/lib/session";
import { cn } from "@/lib/utils";
import { Calendar } from "./calendar";
import { dayName, eventColor, eventInfo, eventText, monthTitle } from "./events";

export const metadata: Metadata = { title: "Agenda" };

const outline = cn(buttonVariants({ variant: "outline" }), "h-11 px-4 text-base");
const square = cn(outline, "w-11 px-0 [&_svg]:size-5");

export default async function AgendaPage({ searchParams }: PageProps<"/agenda">) {
  const actor = await requireActor();
  const params = await searchParams;
  const day = typeof params.dia === "string" ? parsePlainDate(params.dia) : null;
  const month = parseMonth(params.mes) ?? (day ?? todayInSaoPaulo()).slice(0, 7);
  const { today, events, nextDate } = await getMonthAgenda(actor, month);
  const selected = day?.startsWith(month) ? day : null;
  const shown = selected ? events.filter((event) => event.date === selected) : events;
  const monthLink = (months: number) => `/agenda?mes=${addMonths(`${month}-01`, months).slice(0, 7)}`;
  const count = (kind: AgendaEvent["kind"]) => events.filter((event) => event.kind === kind).length;

  return (
    <div className="page-in grid grid-cols-1 gap-8">
      <PageHeader
        title="Agenda"
        intro="O último dia para avisar, o fim de cada contrato e os lembretes, mês a mês."
        actions={
          <Link href="/agenda/conectar" className={onPineButton}>
            <CalendarSync aria-hidden="true" />
            Usar no Google ou Outlook
          </Link>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[2.1fr_1fr]">
        <section className="grid min-w-0 grid-cols-1 gap-5 rounded-xl bg-card p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <h2 aria-live="polite" className="text-2xl font-semibold tracking-tight first-letter:uppercase">{monthTitle(month)}</h2>
            <nav aria-label="Mês" className="flex gap-2">
              <Link href={monthLink(-1)} scroll={false} aria-label="Mês anterior" className={square}><ChevronLeft aria-hidden="true" /></Link>
              <Link href="/agenda" scroll={false} className={outline}>Hoje</Link>
              <Link href={monthLink(1)} scroll={false} aria-label="Próximo mês" className={square}><ChevronRight aria-hidden="true" /></Link>
            </nav>
          </div>
          <Calendar key={month} month={month} today={today} selected={selected} events={events} />
          <ul aria-label="Legenda" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {[
              ["bg-primary", "Data limite em dia"],
              ["bg-highlight", "Decidir em 30 dias"],
              ["bg-tomato", "Prazo passou"],
              ["bg-input", "Fim do contrato"],
              ["bg-chart-blue", "Lembrete"],
            ].map(([color, text]) => (
              <li key={text} className="flex items-center gap-2">
                <span aria-hidden="true" className={cn("size-3 rounded-sm", color)} />
                {text}
              </li>
            ))}
          </ul>
        </section>

        <section className="grid min-w-0 grid-cols-1 content-start gap-4 rounded-xl bg-mint p-5 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4">
            <h2 className="text-lg font-semibold">{selected ? dayName(selected) : "Datas do mês"}</h2>
            {selected ? (
              <Link href={monthLink(0)} scroll={false} className="py-1 font-medium text-primary underline underline-offset-4">
                Ver o mês inteiro
              </Link>
            ) : (
              events.length > 0 && <p className="text-sm text-muted-foreground">{summary(count("DECIDIR"), count("FIM"), count("LEMBRETE"))}</p>
            )}
          </div>
          {shown.length > 0 ? (
            <ul key={selected ?? month} aria-label="Datas" className="grid grid-cols-1 gap-2">
              {shown.map((event, i) => {
                const { date } = event;
                const { id, title, contractId } = eventInfo(event);
                return (
                  <li key={id} className="step-rise" style={{ animationDelay: `${Math.min(i, 10) * 0.04}s` }}>
                    <Link
                      href={`/contratos/${contractId}`}
                      className="flex items-center gap-3.5 rounded-lg bg-card p-3 transition-colors outline-none hover:bg-card/60 focus-visible:ring-3 focus-visible:ring-ring"
                    >
                      <span className={cn("grid size-11 shrink-0 place-items-center rounded-lg text-lg font-semibold tabular-nums", eventColor(event))}>
                        <span aria-hidden="true">{Number(date.slice(8))}</span>
                      </span>
                      <span className="grid min-w-0">
                        <span className="font-medium wrap-anywhere">{title}</span>
                        <span className="text-sm text-muted-foreground">
                          {eventText(event)}
                          <span className="sr-only"> em {formatPlainDate(date)}</span>
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty selected={selected !== null} />
          )}
          {!selected && nextDate && (
            <p className={cn(events.length > 0 && "text-sm")}>
              {events.length > 0 ? "Depois deste mês, a próxima data é " : "A próxima data é "}
              <Link href={`/agenda?dia=${nextDate}`} scroll={false} className="font-medium text-primary underline underline-offset-4">
                {formatPlainDate(nextDate)}
              </Link>
              .
            </p>
          )}
          {events.length === 0 && !nextDate && !selected && <p>Nenhum contrato tem data marcada daqui para a frente.</p>}
        </section>
      </div>
    </div>
  );
}

const Empty = ({ selected }: { selected: boolean }) => <p>{selected ? "Nada neste dia." : "Nada neste mês."}</p>;

function summary(limits: number, ends: number, reminders: number) {
  const parts = [
    limits > 0 && (limits === 1 ? "1 data limite" : `${limits} datas limite`),
    ends > 0 && (ends === 1 ? "1 fim de contrato" : `${ends} fins de contrato`),
    reminders > 0 && (reminders === 1 ? "1 lembrete" : `${reminders} lembretes`),
  ];
  return parts.filter(Boolean).join(", ");
}

