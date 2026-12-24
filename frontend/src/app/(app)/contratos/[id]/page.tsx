import { daysBetween, formatPlainDate, nextPeriodEnd, todayInSaoPaulo } from "@vigente/backend/domain/dates";
import { billingLabels, categoryLabels } from "@vigente/backend/domain/labels";
import { formatMoney, moneyInput } from "@vigente/backend/domain/money";
import { can } from "@vigente/backend/domain/permissions";
import type { Metadata } from "next";
import Link from "next/link";
import { SituationBadge } from "@/components/situation-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDateTime } from "@/lib/dates";
import { deadlineText } from "@/lib/deadline";
import { eventTitles } from "@/lib/events";
import { requireActor } from "@/lib/session";
import { cn } from "@/lib/utils";
import { loadContract } from "../load";
import { DecisionPanel, NoteForm } from "./panels";

export const metadata: Metadata = { title: "Contrato" };

const card = "grid grid-cols-1 content-start gap-5 rounded-xl bg-card p-5";

export default async function ContractPage({ params }: PageProps<"/contratos/[id]">) {
  const actor = await requireActor();
  const contract = await loadContract(actor, (await params).id);
  const canManage = can(actor.role, "contract.manage");
  const today = todayInSaoPaulo();
  const { money, periods, billing } = contract;
  const price = (cents: number | null | undefined) =>
    cents == null ? "Sem valor fixo" : `${formatMoney(cents)} ${billingLabels[billing]}`;

  return (
    <div className="grid grid-cols-1 gap-8">
      <div className="grid gap-3">
        <SituationBadge situation={contract.situation} decision={contract.decision} />
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold wrap-anywhere">{contract.title}</h1>
            <p className="text-lg text-muted-foreground wrap-anywhere">{contract.supplier}</p>
          </div>
          {canManage && contract.situation !== "ENCERRADO" && (
            <Link href={`/contratos/${contract.id}/editar`} className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4 text-base")}>
              Editar
            </Link>
          )}
        </div>
        <p className="text-xl font-semibold">
          {deadlineText({
            ...contract,
            daysToDecide: daysBetween(today, contract.decideBy),
            daysToEnd: daysBetween(today, contract.endsOn),
          })}
        </p>
      </div>

      {canManage && (
        <DecisionPanel
          id={contract.id}
          version={contract.version}
          actions={contract.actions}
          nextEnd={nextPeriodEnd(contract.startsOn, contract.endsOn)}
          amount={money?.amountCents != null ? moneyInput(money.amountCents) : ""}
          billingLabel={billingLabels[billing]}
          closingRisk={
            contract.situation === "PRAZO_PERDIDO" && contract.autoRenews
              ? "O prazo de aviso já passou e este contrato renova sozinho. Confirme com o fornecedor se ele aceita o encerramento."
              : undefined
          }
        />
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <div className="grid grid-cols-1 gap-6">
          <section className={card}>
            <h2 className="text-lg font-semibold">Dados do contrato</h2>
            <dl className="grid gap-4 sm:grid-cols-2 [&_dd]:wrap-anywhere [&_dt]:text-sm [&_dt]:text-muted-foreground">
              <Item label={contract.startsOn > today ? "Próximo período" : "Período"}>
                {formatPlainDate(contract.startsOn)} a {formatPlainDate(contract.endsOn)}
              </Item>
              <Item label="Aviso">
                {contract.noticeDays === 0 ? "Não exige" : `${contract.noticeDays} dias antes`}
              </Item>
              {money && <Item label="Valor">{price(money.amountCents)}</Item>}
              {money?.proposedCents != null && <Item label="Valor que o fornecedor pediu">{price(money.proposedCents)}</Item>}
              <Item label="Se ninguém decidir">{contract.autoRenews ? "Renova sozinho" : "Termina no fim"}</Item>
              <Item label="Categoria">{categoryLabels[contract.category]}</Item>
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
            <section className={card}>
              <h2 className="text-lg font-semibold">Períodos anteriores</h2>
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
            </section>
          )}
        </div>

        <section className={card}>
          <h2 className="text-lg font-semibold">Histórico</h2>
          {canManage && <NoteForm id={contract.id} />}
          <ul aria-label="Histórico" className="divide-y border-t">
            {contract.events.map((event) => (
              <li key={event.id} className="grid gap-1 py-3">
                <p className="font-medium">{eventTitles[event.type]}</p>
                {event.text && <p className="whitespace-pre-wrap wrap-anywhere">{event.text}</p>}
                <p className="text-sm text-muted-foreground">
                  {event.authorName}, {formatDateTime(event.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </section>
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
