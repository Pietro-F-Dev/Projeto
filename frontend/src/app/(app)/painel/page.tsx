import { roleLabels } from "@vigente/backend/domain/labels";
import { can } from "@vigente/backend/domain/permissions";
import { getCompany } from "@vigente/backend/server/companies";
import { getDashboard } from "@vigente/backend/server/contract-search";
import { listMyReminders } from "@vigente/backend/server/reminders";
import { getOverview } from "@vigente/backend/server/reports";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ColumnChart } from "@/components/charts/column-chart";
import { SituationRing } from "@/components/charts/situation-ring";
import { ContractList } from "@/components/contract-list";
import { EmptyState } from "@/components/empty-state";
import { Panel } from "@/components/panel";
import { ReminderList } from "@/components/reminder-list";
import { Timeline, TIMELINE_ON_PHONE } from "@/components/timeline";
import { highlightButton } from "@/components/page-header";
import { buttonVariants } from "@/components/ui/button";
import { axisMoney, contracts, money, roundMoney } from "@/lib/format";
import { requireActor } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Painel" };

const textLink = "w-fit py-1 font-medium text-primary underline underline-offset-4";

export default async function DashboardPage() {
  const actor = await requireActor();
  const [company, dashboard, overview, mine] = await Promise.all([
    getCompany(actor),
    getDashboard(actor),
    getOverview(actor),
    listMyReminders(actor),
  ]);
  const { registered, active, monthlyCents, urgent, urgentTotal, timeline, timelineTotal, today } = dashboard;
  const { situations, deadlines, costs, savedThisYearCents } = overview;
  const canManage = can(actor.role, "contract.manage");
  const hasSide = mine.total > 0 || costs !== null;
  // Com poucas linhas, esticar deixaria buracos.
  const stretch = hasSide && urgent.length >= 5;

  const deadlineChart = (color: string, height?: string) => (
    <ColumnChart
      title="Datas limite por mês"
      description="Quantos contratos pedem decisão em cada mês."
      data={deadlines.map(({ month, count }) => ({ month, value: count }))}
      format={contracts}
      formatAxis={(value) => String(value)}
      minTop={2}
      color={color}
      height={height}
    />
  );

  return (
    <div className="page-in grid grid-cols-1 gap-8">
      <div className="on-pine full-bleed -mt-8 grid grid-cols-1 gap-8 bg-pine pt-7 pb-10 max-sm:gap-5 max-sm:pt-3 max-sm:pb-8">
        <div className="flex items-center justify-between gap-4">
          <div className="grid min-w-0 gap-1">
            <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere max-sm:text-xl">{company.name}</h1>
            <p className="text-sm text-muted-foreground">Seu papel: {roleLabels[actor.role]}</p>
          </div>
          {canManage && (
            <Link href="/contratos/novo" className={cn(highlightButton, "max-sm:px-3.5")}>
              <Plus aria-hidden="true" />
              Novo contrato
            </Link>
          )}
        </div>

        {registered > 0 && (
          <div className={cn("grid grid-cols-1 gap-x-14 gap-y-7 lg:gap-y-10", monthlyCents !== null && "lg:grid-cols-[auto_1fr]")}>
            {monthlyCents !== null && (
              <dl className="grid content-start gap-1 lg:content-center">
                <dt className="text-muted-foreground">Custo por mês hoje</dt>
                <dd className="number-in text-[3.25rem] leading-none font-semibold tracking-tight sm:text-7xl xl:text-8xl">{roundMoney(monthlyCents)}</dd>
                <dd className="mt-1 text-muted-foreground lg:mt-3 lg:text-lg">{roundMoney(monthlyCents * 12)} por ano neste ritmo</dd>
                {savedThisYearCents !== null && savedThisYearCents > 0 && (
                  <dd className="mt-1 lg:text-lg">
                    <Link href="/relatorios" className="font-medium text-highlight underline underline-offset-4">
                      {roundMoney(savedThisYearCents)} de economia em {today.slice(0, 4)}
                    </Link>
                  </dd>
                )}
              </dl>
            )}
            {/* No computador, a divisão por situação fecha a faixa de ponta a ponta. */}
            <div className="lg:order-1 lg:col-span-full">
              <SituationRing active={active} rows={situations} />
            </div>
            <div className="min-w-0 border-t border-white/15 pt-6 lg:border-0 lg:pt-0">
              {costs ? (
                <ColumnChart
                  title="Custo já contratado"
                  description="Próximos 12 meses, sem prever renovações."
                  data={costs.map(({ month, cents }) => ({ month, value: cents }))}
                  format={money}
                  formatAxis={axisMoney}
                  minTop={100}
                  color="bg-leaf"
                  height="h-32 sm:h-44"
                />
              ) : (
                deadlineChart("bg-chart-blue-light", "h-32 sm:h-44")
              )}
            </div>
          </div>
        )}
      </div>

      {registered === 0 ? (
        <EmptyState art="contrato" title="Nenhum contrato cadastrado.">
          {canManage ? (
            <>
              <p className="max-w-[55ch] text-muted-foreground">
                Comece por um que renova sozinho, como o aluguel ou a internet. Com o fim e os dias de aviso, você já vê até
                quando pode decidir.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/contratos/novo" className={cn(buttonVariants(), "h-11 px-5 text-base")}>Cadastrar o primeiro</Link>
                <Link href="/contratos/importar" className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4 text-base")}>Importar uma planilha</Link>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">Quando a equipe cadastrar o primeiro, os prazos aparecem aqui.</p>
          )}
        </EmptyState>
      ) : (
        <>
          <div className={cn("grid grid-cols-1 gap-x-6 gap-y-8", hasSide && "lg:grid-cols-[2.1fr_1fr] lg:grid-rows-[auto_1fr]")}>
            {mine.total > 0 && (
              <section className="grid min-w-0 grid-cols-1 content-start gap-4 lg:col-start-2">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                  <h2 className="text-xl font-semibold tracking-tight">Seus lembretes</h2>
                  <Link href="/agenda" className={textLink}>
                    {mine.total > mine.reminders.length ? `${mine.reminders.length} de ${mine.total}, ver a agenda` : "Ver a agenda"}
                  </Link>
                </div>
                <div className="rounded-xl bg-card p-4">
                  <ReminderList reminders={mine.reminders} label="Seus lembretes" showContract />
                </div>
              </section>
            )}
            <section className={cn("grid min-w-0 grid-cols-1 content-start gap-4", hasSide && "lg:col-start-1 lg:row-span-2 lg:row-start-1", stretch && "lg:grid-rows-[auto_1fr] lg:content-stretch")}>
              <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                <h2 className="text-xl font-semibold tracking-tight">Decidir primeiro</h2>
                {urgentTotal > urgent.length && (
                  <Link href="/contratos" className={textLink}>
                    Ver todos os {urgentTotal}
                  </Link>
                )}
              </div>
              {urgent.length === 0 ? (
                <EmptyState art="calendario" title="Nada para decidir nos próximos 30 dias.">
                  <p className="text-muted-foreground">Quando uma data limite se aproximar, o contrato aparece aqui.</p>
                </EmptyState>
              ) : (
                <ContractList contracts={urgent} label="Decidir primeiro" brief stretch={stretch} />
              )}
            </section>
            {costs && (
              <div className="grid min-w-0 lg:col-start-2">
                <Panel tone="sky">{deadlineChart("bg-chart-blue", "h-32 sm:h-44")}</Panel>
              </div>
            )}
          </div>

          {timeline.length > 0 && (
            <section className="on-pine grid min-w-0 grid-cols-1 content-start gap-5 rounded-xl bg-pine p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                <h2 className="text-xl font-semibold tracking-tight">Próximos 12 meses</h2>
                {timelineTotal > TIMELINE_ON_PHONE && (
                  <Link href="/contratos" className={cn(textLink, "text-highlight", timelineTotal <= timeline.length && "md:hidden")}>
                    Ver todos os {timelineTotal}
                  </Link>
                )}
              </div>
              <Timeline contracts={timeline} today={today} />
            </section>
          )}
        </>
      )}
    </div>
  );
}
