import { roleLabels, situationLabels } from "@vigente/backend/domain/labels";
import { can } from "@vigente/backend/domain/permissions";
import { getCompany } from "@vigente/backend/server/companies";
import { getDashboard } from "@vigente/backend/server/contract-search";
import { getOverview } from "@vigente/backend/server/reports";
import type { Metadata } from "next";
import Link from "next/link";
import { BarList } from "@/components/charts/bar-list";
import { ColumnChart } from "@/components/charts/column-chart";
import { Stats } from "@/components/charts/stats";
import { ContractList } from "@/components/contract-list";
import { situationColors } from "@/components/situation-badge";
import { Panel } from "@/components/panel";
import { Timeline } from "@/components/timeline";
import { buttonVariants } from "@/components/ui/button";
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
  const { situations, deadlines, costs } = overview;
  const canManage = can(actor.role, "contract.manage");
  const count = (name: string) => situations.find((row) => row.situation === name)?.count ?? 0;

  return (
    <div className="grid grid-cols-1 gap-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="grid min-w-0 gap-1">
          <h1 className="text-2xl font-semibold wrap-anywhere">{company.name}</h1>
          <p className="text-sm text-muted-foreground">Seu papel: {roleLabels[actor.role]}</p>
        </div>
        {canManage && (
          <Link href="/contratos/novo" className={cn(buttonVariants(), "h-11 px-5 text-base")}>
            Novo contrato
          </Link>
        )}
      </div>

      {registered === 0 ? (
        <p className="rounded-xl bg-card p-6">
          Nenhum contrato cadastrado.
          {canManage && " Comece por um que renova sozinho, como o aluguel ou a internet."}
        </p>
      ) : (
        <>
          <Stats
            items={[
              ...(monthlyCents !== null
                ? [{ label: "Custo por mês hoje", value: roundMoney(monthlyCents), note: `${roundMoney(monthlyCents * 12)} por ano neste ritmo`, tone: "pine" as const }]
                : []),
              { label: "Contratos vigentes", value: String(active), tone: "mint" },
              { label: "Para decidir em 30 dias", value: String(count("DECIDIR")), tone: "lemon" },
              { label: "Prazo perdido ou vencido", value: String(count("PRAZO_PERDIDO") + count("VENCIDO")), tone: "blush" },
            ]}
          />

          <section className="grid grid-cols-1 gap-4">
            <h2 className="text-lg font-semibold">Decidir primeiro</h2>
            {urgent.length === 0 ? (
              <p className="rounded-xl bg-card p-6">Nada para decidir nos próximos 30 dias.</p>
            ) : (
              <ContractList contracts={urgent} label="Decidir primeiro" />
            )}
            {urgentTotal > urgent.length && (
              <Link href="/contratos" className={textLink}>
                Ver a lista completa, com {urgentTotal} para decidir
              </Link>
            )}
          </section>

          <div className={cn("grid grid-cols-1 gap-4", costs ? "lg:grid-cols-3" : "lg:grid-cols-2")}>
            {costs && (
              <Panel tone="mint"><ColumnChart
                title="Custo já contratado"
                description="Próximos 12 meses, sem prever renovações."
                data={costs.map(({ month, cents }) => ({ month, value: cents }))}
                format={money}
                formatAxis={axisMoney}
                minTop={100}
              /></Panel>
            )}
            <Panel tone="sky"><ColumnChart
              title="Datas limite por mês"
              description="Quantos contratos pedem decisão em cada mês."
              data={deadlines.map(({ month, count }) => ({ month, value: count }))}
              format={contracts}
              formatAxis={(value) => String(value)}
              minTop={2}
              color="bg-chart-blue"
            /></Panel>
            <Panel><BarList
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
            /></Panel>
          </div>

          {timeline.length > 0 && (
            <section className="grid grid-cols-1 gap-4">
              <h2 className="text-lg font-semibold">Próximos 12 meses</h2>
              <Panel><Timeline contracts={timeline} today={today} /></Panel>
              {timelineTotal > timeline.length && (
                <Link href="/contratos" className={textLink}>
                  Ver todos os {timelineTotal} contratos em andamento
                </Link>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
