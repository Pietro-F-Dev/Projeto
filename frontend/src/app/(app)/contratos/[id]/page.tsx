import { adjustLabels, compareCosts, formatPercent } from "@vigente/backend/domain/adjustment";
import { addDays, daysBetween, formatPlainDate, nextPeriodEnd, todayInSaoPaulo } from "@vigente/backend/domain/dates";
import { billingLabels, categoryLabels } from "@vigente/backend/domain/labels";
import { formatMoney, moneyInput } from "@vigente/backend/domain/money";
import { can } from "@vigente/backend/domain/permissions";
import { getExpectedRenewal } from "@vigente/backend/server/adjustment";
import { listQuotes } from "@vigente/backend/server/quotes";
import { listContractReminders } from "@vigente/backend/server/reminders";
import { listAssignees } from "@vigente/backend/server/team";
import { FileText, Pencil } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CategoryIcon } from "@/components/category-icon";
import { ContractLine } from "@/components/contract-line";
import { DateTile } from "@/components/date-tile";
import { Fold } from "@/components/fold";
import { Morph } from "@/components/morph";
import { onPineButton, PageHeader } from "@/components/page-header";
import { ReminderList } from "@/components/reminder-list";
import { SituationBadge } from "@/components/situation-badge";
import { ruleText } from "@/lib/adjustment";
import { formatDateTime, formatMonth } from "@/lib/dates";
import { deadlineText } from "@/lib/deadline";
import { eventLooks, eventTitles } from "@/lib/events";
import { requireActor } from "@/lib/session";
import { cn } from "@/lib/utils";
import { loadContract } from "../load";
import { CompareList, QuoteForm, type CompareRow } from "./compare";
import { DecisionPanel, NoteForm } from "./panels";
import { ReminderForm } from "./reminder-form";

export const metadata: Metadata = { title: "Contrato" };

const card = "grid grid-cols-1 content-start gap-5 rounded-xl bg-card p-5 sm:p-6";
/** Consulta, não ação: sem quadro, para a decisão se destacar. */
const flat = "grid grid-cols-1 content-start gap-5 border-t-2 border-input/60 pt-5";

export default async function ContractPage({ params }: PageProps<"/contratos/[id]">) {
  const actor = await requireActor();
  const contract = await loadContract(actor, (await params).id);
  const canManage = can(actor.role, "contract.manage");
  const [reminders, people, quotes, expected] = await Promise.all([
    listContractReminders(actor, contract.id),
    canManage ? listAssignees(actor) : [],
    canManage ? listQuotes(actor, contract.id) : [],
    getExpectedRenewal(actor, contract),
  ]);
  const today = todayInSaoPaulo();
  // Uma semana antes da data limite, se ainda der.
  const suggested = [addDays(contract.decideBy, -7), addDays(today, 1)].sort()[1];
  const { money, periods, billing } = contract;
  const price = (cents: number | null | undefined) =>
    cents == null ? "Sem valor fixo" : `${formatMoney(cents)} ${billingLabels[billing]}`;

  const base = expected?.amountCents ?? money?.amountCents ?? null;
  const rows: CompareRow[] = compareCosts(base === null ? null : { amountCents: base, billing }, quotes).map((row) => {
    const quote = quotes.find(({ id }) => id === row.id);
    return {
      ...row,
      name: quote?.supplier ?? `Continuar com ${contract.supplier}`,
      detail: quote
        ? `${formatMoney(quote.amountCents)} ${billingLabels[quote.billing]}`
        : `${price(base)}, ${expected ? "com o reajuste previsto" : "valor de hoje"}`,
      notes: quote?.notes ?? null,
    };
  });

  return (
    <div className="page-in grid grid-cols-1 gap-8">
      <PageHeader
        title={contract.title}
        morph={`nome-${contract.id}`}
        situation={contract.situation}
        intro={contract.supplier}
        actions={
          canManage &&
          contract.situation !== "ENCERRADO" && (
            <>
              <Link href={`/contratos/${contract.id}/carta`} className={onPineButton}>
                <FileText aria-hidden="true" />
                Carta de aviso
              </Link>
              <Link href={`/contratos/${contract.id}/editar`} className={onPineButton}>
                <Pencil aria-hidden="true" />
                Editar
              </Link>
            </>
          )
        }
      >
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Morph name={`data-${contract.id}`}><DateTile contract={contract} /></Morph>
          <div className="grid min-w-0 flex-1 basis-52 gap-1">
            <p className="text-xl font-semibold">
              {deadlineText({
                ...contract,
                daysToDecide: daysBetween(today, contract.decideBy),
                daysToEnd: daysBetween(today, contract.endsOn),
              })}
            </p>
            <SituationBadge situation={contract.situation} decision={contract.decision} onPine />
          </div>
        </div>
        <ContractLine
          startsOn={contract.startsOn}
          decideBy={contract.decideBy}
          endsOn={contract.endsOn}
          today={today}
          closing={contract.situation === "ENCERRANDO" || contract.situation === "ENCERRADO"}
        />
      </PageHeader>

      {/* No computador, duas colunas que crescem sozinhas. No celular, uma só, com a comparação logo depois da decisão. */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <div className="grid grid-cols-1 gap-6 max-lg:contents">
          {canManage && (
            <DecisionPanel
              id={contract.id}
              version={contract.version}
              situation={contract.situation}
              consequence={
                contract.situation === "ENCERRADO" || contract.situation === "ENCERRANDO"
                  ? "O fornecedor já deve ter sido avisado. Se a decisão mudou, dá para voltar atrás."
                  : contract.autoRenews
                    ? "Sem decisão, este contrato se renova por conta própria."
                    : "Sem decisão, este contrato acaba no fim do período."
              }
              actions={contract.actions}
              nextEnd={nextPeriodEnd(contract.startsOn, contract.endsOn)}
              amount={money?.amountCents != null ? moneyInput(money.amountCents) : ""}
              billingLabel={billingLabels[billing]}
              expectedCents={expected?.amountCents ?? null}
              closingRisk={
                contract.situation === "PRAZO_PERDIDO" && contract.autoRenews
                  ? "O prazo de aviso já passou e este contrato renova sozinho. Confirme com o fornecedor se ele aceita o encerramento."
                  : undefined
              }
            />
          )}
          <section className={cn(card, "max-lg:order-3")}>
            <h2 className="text-lg font-semibold">Lembretes</h2>
            {reminders.length > 0 ? (
              <ReminderList reminders={reminders} label="Lembretes" canDelete={canManage} />
            ) : (
              <p className="text-muted-foreground">Nenhum lembrete neste contrato.</p>
            )}
            {canManage && (
              <ReminderForm contractId={contract.id} people={people} me={actor.userId} today={today} suggested={suggested} />
            )}
          </section>
          <section className={cn(flat, "max-lg:order-4")}>
            <h2 className="text-lg font-semibold">Dados do contrato</h2>
            <dl className="grid gap-4 sm:grid-cols-2 [&_dd]:wrap-anywhere [&_dt]:text-sm [&_dt]:text-muted-foreground">
              <Item label="Aviso">
                {contract.noticeDays === 0 ? "Não exige" : `${contract.noticeDays} dias antes`}
              </Item>
              {money && <Item label="Valor">{price(money.amountCents)}</Item>}
              {money?.proposedCents != null && <Item label="Valor que o fornecedor pediu">{price(money.proposedCents)}</Item>}
              {contract.adjustBy && <Item label="Reajuste na renovação">{ruleText(contract)}</Item>}
              {/* Para quem decide, isto já está no quadro da decisão. */}
              {!canManage && <Item label="Se ninguém decidir">{contract.autoRenews ? "Renova sozinho" : "Termina no fim"}</Item>}
              <Item label="Categoria">
                <span className="flex items-center gap-2">
                  <CategoryIcon category={contract.category} />
                  {categoryLabels[contract.category]}
                </span>
              </Item>
              <Item label="Responsável">{contract.owner?.name ?? "Ninguém"}</Item>
              {money?.documentUrl && (
                <Item label="Documento">
                  <a href={money.documentUrl} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline">
                    Abrir documento
                  </a>
                </Item>
              )}
            </dl>
            {contract.notes && <p className="border-t pt-4 whitespace-pre-wrap wrap-anywhere">{contract.notes}</p>}
          </section>
          {periods.length > 0 && (
            <Fold title="Períodos anteriores" hint={String(periods.length)} className="max-lg:order-5">
              <ul className="divide-y border-t">
                {periods.map((period) => (
                  <li key={period.id} className="flex flex-wrap justify-between gap-x-6 py-3">
                    <span>
                      {formatPlainDate(period.startsOn)} a {formatPlainDate(period.endsOn)}
                    </span>
                    {money && (
                      <span className="font-medium">
                        {period.amountCents == null
                          ? "Sem valor fixo"
                          : `${formatMoney(period.amountCents)} ${billingLabels[period.billing]}`}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </Fold>
          )}
        </div>
        <div className="grid grid-cols-1 gap-6 max-lg:contents">
          {canManage && contract.situation !== "ENCERRADO" && (
            <section className={cn(card, "max-lg:order-2")}>
              <div className="grid gap-1">
                <h2 className="text-lg font-semibold">Comparar antes de renovar</h2>
                <p className="text-muted-foreground">
                  {expected && money?.amountCents != null
                    ? `${expected.month ? `${adjustLabels[contract.adjustBy!]} de ${formatPercent(expected.percent)} em 12 meses, até ${formatMonth(expected.month)}` : `Reajuste fixo de ${formatPercent(expected.percent)}`}: de ${formatMoney(money.amountCents)} para ${price(expected.amountCents)}.`
                    : contract.adjustBy && money?.amountCents != null
                      ? `Não foi possível consultar o ${adjustLabels[contract.adjustBy]} agora. A comparação usa o valor de hoje.`
                      : "Recebeu outra oferta? Guarde aqui e veja quanto custa em um ano."}
                </p>
              </div>
              {/* Só o valor de hoje já está nos dados do contrato. */}
              {(quotes.length > 0 || expected) && <CompareList rows={rows} />}
              <QuoteForm contractId={contract.id} billing={billing} />
            </section>
          )}
          <section className={cn(flat, "max-lg:order-6")}>
            <h2 className="text-lg font-semibold">Histórico</h2>
            {canManage && <NoteForm id={contract.id} />}
            <EventList label="Histórico" events={contract.events.slice(0, 3)} />
            {contract.events.length > 3 && (
              <details className="group/older">
                <summary className="w-fit cursor-pointer py-2 font-medium text-primary underline underline-offset-4 group-open/older:hidden">
                  Ver mais {contract.events.length - 3}
                </summary>
                <EventList label="Histórico mais antigo" events={contract.events.slice(3)} />
              </details>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

type Events = Awaited<ReturnType<typeof loadContract>>["events"];

function EventList({ label, events }: { label: string; events: Events }) {
  return (
    <ul aria-label={label}>
      {events.map((event) => {
        const { icon: Icon, color } = eventLooks[event.type];
        return (
          <li key={event.id} className="group/event relative flex gap-4 pb-6 last:pb-0">
            <span aria-hidden="true" className="absolute top-9 bottom-0 left-[1.0625rem] w-0.5 bg-border group-last/event:hidden" />
            <span aria-hidden="true" className={cn("grid size-9 shrink-0 place-items-center rounded-full", color)}>
              <Icon className="size-4.5" />
            </span>
            <div className="grid min-w-0 gap-0.5 pt-1.5">
              <p className="font-medium">{eventTitles[event.type]}</p>
              {event.text && <p className="whitespace-pre-wrap wrap-anywhere">{event.text}</p>}
              <p className="text-sm text-muted-foreground">
                {event.authorName}, {formatDateTime(event.createdAt)}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
