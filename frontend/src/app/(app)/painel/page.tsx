import { roleLabels } from "@vigente/backend/domain/labels";
import { formatMoney } from "@vigente/backend/domain/money";
import { can } from "@vigente/backend/domain/permissions";
import { getCompany } from "@vigente/backend/server/companies";
import { getDashboard } from "@vigente/backend/server/contract-search";
import type { Metadata } from "next";
import Link from "next/link";
import { ContractList } from "@/components/contract-list";
import { Timeline } from "@/components/timeline";
import { buttonVariants } from "@/components/ui/button";
import { requireActor } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Painel" };

export default async function DashboardPage() {
  const actor = await requireActor();
  const [company, dashboard] = await Promise.all([getCompany(actor), getDashboard(actor)]);
  const { registered, active, monthlyCents, urgent, urgentTotal, timeline, timelineTotal, today } = dashboard;
  const canManage = can(actor.role, "contract.manage");

  return (
    <div className="grid grid-cols-1 gap-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="grid min-w-0 gap-1">
          <h1 className="text-3xl font-bold wrap-anywhere">{company.name}</h1>
          <p className="text-muted-foreground">Seu papel: {roleLabels[actor.role]}</p>
        </div>
        {canManage && (
          <Link href="/contratos/novo" className={cn(buttonVariants(), "h-11 px-5 text-base")}>
            Novo contrato
          </Link>
        )}
      </div>

      {registered === 0 ? (
        <p className="rounded-md border border-dashed bg-card p-6">
          Nenhum contrato cadastrado.
          {canManage && " Comece por um que renova sozinho, como o aluguel ou a internet."}
        </p>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
              <h2 className="text-2xl font-bold">Decidir primeiro</h2>
              <p className="text-muted-foreground">
                {active === 1 ? "1 contrato vigente" : `${active} contratos vigentes`}
                {monthlyCents !== null && (
                  <>
                    , somando <strong className="text-foreground">{formatMoney(monthlyCents)}</strong> por mês
                  </>
                )}
              </p>
            </div>
            {urgent.length === 0 ? (
              <p className="rounded-md border bg-card p-6">Nada para decidir nos próximos 30 dias.</p>
            ) : (
              <ContractList contracts={urgent} label="Decidir primeiro" />
            )}
            {urgentTotal > urgent.length && (
              <Link href="/contratos" className="font-medium text-primary underline">
                Ver a lista completa, com {urgentTotal} para decidir
              </Link>
            )}
          </section>
          {timeline.length > 0 && (
            <section className="grid grid-cols-1 gap-4">
              <h2 className="text-2xl font-bold">Próximos 12 meses</h2>
              <Timeline contracts={timeline} today={today} />
              {timelineTotal > timeline.length && (
                <p>
                  Os {timeline.length} com data limite mais próxima.{" "}
                  <Link href="/contratos" className="font-medium text-primary underline">
                    Ver todos os contratos
                  </Link>
                </p>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
