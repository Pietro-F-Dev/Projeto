import { roleLabels, situationLabels } from "@vigente/backend/domain/labels";
import { can } from "@vigente/backend/domain/permissions";
import { getCompany } from "@vigente/backend/server/companies";
import { getDashboard } from "@vigente/backend/server/contract-search";
import { getOverview } from "@vigente/backend/server/reports";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BarList } from "@/components/charts/bar-list";
import { ColumnChart } from "@/components/charts/column-chart";
import { ContractList } from "@/components/contract-list";
import { situationColors } from "@/components/situation-badge";
import { Panel } from "@/components/panel";
import { Timeline } from "@/components/timeline";
import { highlightButton } from "@/components/page-header";
import { axisMoney, contracts, money, roundMoney } from "@/lib/format";
import { requireActor } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Painel" };

const textLink = "w-fit py-1 font-medium text-primary underline underline-offset-4";

export default async function DashboardPage() {
  const actor = await requireActor();
  const [company, dashboard, overview] = await Promise.all([
    getCompany(actor),
    getDashboard(actor),
    getOverview(actor),
  ]);
  const { registered, active, monthlyCents, urgent, urgentTotal, timeline, timelineTotal, today } = dashboard;
  const { situations, deadlines, costs, savedThisYearCents } = overview;
  const canManage = can(actor.role, "contract.manage");
  const count = (name: string) => situations.find((row) => row.situation === name)?.count ?? 0;

  const toDecide = count("DECIDIR");
  const late = count("PRAZO_PERDIDO") + count("VENCIDO");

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
      <div className="on-pine full-bleed -mt-8 grid grid-cols-1 gap-8 bg-pine pt-7 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="grid min-w-0 gap-1">
            <h1 className="text-3xl font-semibold tracking-tight wrap-anywhere">{company.name}</h1>
            <p className="text-sm text-muted-foreground">Seu papel: {roleLabels[actor.role]}</p>
          </div>
          {canManage && (
            <Link
              href="/contratos/novo"
              className={highlightButton}
            >
              <Plus aria-hidden="true" />
              Novo contrato
            </Link>
          )}
        </div>

        {registered > 0 && (
          <div className="grid grid-cols-1 gap-x-12 gap-y-8 lg:grid-cols-[1fr_1.15fr]">
            <dl className="grid grid-cols-3 content-between gap-x-2 gap-y-7 sm:gap-x-3">
              {monthlyCents !== null && (
                <div className="col-span-3 grid gap-1">
                  <dt className="text-muted-foreground">Custo por mês hoje</dt>
                  <dd className="number-in text-5xl font-semibold tracking-tight sm:text-7xl">{roundMoney(monthlyCents)}</dd>
                  <dd className="text-muted-foreground">{roundMoney(monthlyCents * 12)} por ano neste ritmo</dd>
                  {savedThisYearCents !== null && savedThisYearCents > 0 && (
                    <dd className="mt-3">
                      <Link href="/relatorios" className="font-medium text-highlight underline underline-offset-4">
                        {roundMoney(savedThisYearCents)} de economia em {today.slice(0, 4)}
                      </Link>
                    </dd>
                  )}
                </div>
              )}
              <Figure label="Contratos vigentes" value={active} className="bg-leaf text-pine" wide={!costs} />
              <Figure label="Para decidir em 30 dias" value={toDecide} className="bg-highlight text-pine" wide={!costs} />
              <Figure label="Prazo perdido ou vencido" value={late} className="bg-tomato text-pine" wide={!costs} />
            </dl>
            <div className="min-w-0 rounded-xl bg-white/[0.06] p-5 ring-1 ring-white/10 sm:p-6">
              {costs ? (
                <ColumnChart
                  title="Custo já contratado"
                  description="Próximos 12 meses, sem prever renovações."
                  data={costs.map(({ month, cents }) => ({ month, value: cents }))}
                  format={money}
                  formatAxis={axisMoney}
                  minTop={100}
                  color="bg-leaf"
                />
              ) : (
                deadlineChart("bg-chart-blue-light")
              )}
            </div>
          </div>
        )}
      </div>

      {registered === 0 ? (
        <p className="rounded-xl bg-card p-6">
          Nenhum contrato cadastrado.
          {canManage && (
            <>
              {" "}Comece por um que renova sozinho, como o aluguel ou a internet, ou{" "}
              <Link href="/contratos/importar" className="font-medium text-primary underline">importe uma planilha</Link>.
            </>
          )}
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-x-6 gap-y-8 lg:grid-cols-[2.1fr_1fr]">
            <section className="grid min-w-0 grid-cols-1 gap-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                <h2 className="text-xl font-semibold tracking-tight">Decidir primeiro</h2>
                {urgentTotal > urgent.length && (
                  <Link href="/contratos" className={textLink}>
                    Ver a lista completa, com {urgentTotal} para decidir
                  </Link>
                )}
              </div>
              {urgent.length === 0 ? (
                <p className="rounded-xl bg-card p-6">Nada para decidir nos próximos 30 dias.</p>
              ) : (
                <ContractList contracts={urgent} label="Decidir primeiro" />
              )}
            </section>
            <div className="min-w-0 rounded-xl bg-mint p-5 sm:p-6 lg:mt-12">
              <BarList
                title="Contratos por situação"
                description="Clique em uma situação para ver a lista."
                rows={situations.map(({ situation, count }) => ({
                  key: situation,
                  label: situationLabels[situation],
                  value: count,
                  text: String(count),
                  href: `/contratos?situacao=${situation}`,
                  color: situationColors[situation],
                }))}
                fill
              />
            </div>
          </div>

          <div className={cn("grid grid-cols-1 gap-6", costs && timeline.length > 0 && "lg:grid-cols-[2.1fr_1fr]")}>
            {timeline.length > 0 && (
              <section className="on-pine grid min-w-0 grid-cols-1 content-start gap-5 rounded-xl bg-pine p-5 sm:p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-x-6">
                  <h2 className="text-xl font-semibold tracking-tight">Próximos 12 meses</h2>
                  {timelineTotal > timeline.length && (
                    <Link href="/contratos" className={cn(textLink, "text-highlight")}>
                      Ver todos os {timelineTotal} contratos em andamento
                    </Link>
                  )}
                </div>
                <Timeline contracts={timeline} today={today} />
              </section>
            )}
            {costs && <Panel tone="sky">{deadlineChart("bg-chart-blue", "h-44 lg:h-72")}</Panel>}
          </div>
        </>
      )}
    </div>
  );
}

/** Número com a cor do seu significado. Zero fica neutro: não há o que chamar a atenção. */
function Figure({ label, value, className, wide }: { label: string; value: number; className: string; wide: boolean }) {
  return (
    <div
      className={cn(
        "flex flex-col-reverse justify-end gap-1 rounded-xl p-3 sm:p-4",
        wide && "lg:col-span-3 lg:flex-row-reverse lg:items-center lg:gap-5 lg:px-6 lg:py-7",
        value > 0 ? className : "bg-white/10",
      )}
    >
      <dt className={cn("text-sm leading-snug", wide && "lg:mr-auto lg:text-lg")}>{label}</dt>
      <dd className="number-in text-4xl font-semibold tracking-tight">{value}</dd>
    </div>
  );
}
