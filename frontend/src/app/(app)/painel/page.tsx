import { roleLabels, statusLabels } from "@vigente/backend/domain/labels";
import { orderStatuses } from "@vigente/backend/domain/order-status";
import { can } from "@vigente/backend/domain/permissions";
import { getCompany } from "@vigente/backend/server/companies";
import { getBoard } from "@vigente/backend/server/order-search";
import type { Metadata } from "next";
import Link from "next/link";
import { OrderCard } from "@/components/order-card";
import { buttonVariants } from "@/components/ui/button";
import { requireActor } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Painel" };

export default async function DashboardPage({ searchParams }: PageProps<"/painel">) {
  const actor = await requireActor();
  const [company, board, { etapa }] = await Promise.all([getCompany(actor), getBoard(actor), searchParams]);
  const selected = orderStatuses.find((status) => status === etapa);
  const open = board.reduce((sum, column) => sum + column.total, 0);

  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid min-w-0 gap-1">
          <h1 className="text-3xl font-bold wrap-anywhere">{company.name}</h1>
          <p className="text-muted-foreground">Seu papel: {roleLabels[actor.role]}</p>
        </div>
        {can(actor.role, "order.create") && (
          <Link href="/ordens/nova" className={cn(buttonVariants(), "h-11 px-5 text-base")}>
            Nova ordem
          </Link>
        )}
      </div>
      {open === 0 ? (
        <p className="rounded-lg border border-dashed bg-card p-6">Nenhuma ordem em andamento.</p>
      ) : (
        <>
          {/* No celular, uma etapa por vez ou todas em sequência. No computador, colunas. */}
          <nav aria-label="Etapas" className="flex flex-wrap gap-2 lg:hidden">
            <StageLink href="/painel" current={!selected} label={`Todas (${open})`} />
            {board
              .filter(({ total, status }) => total > 0 || status === selected)
              .map(({ status, total }) => (
                <StageLink
                  key={status}
                  href={`/painel?etapa=${status}`}
                  current={status === selected}
                  label={`${statusLabels[status]} (${total})`}
                />
              ))}
          </nav>
          <div className="grid grid-cols-1 gap-6 lg:grid-flow-col lg:auto-cols-[minmax(11rem,1fr)] lg:grid-cols-none lg:gap-3 lg:overflow-x-auto lg:p-1">
            {board.map(({ status, total, orders }) => (
              <section
                key={status}
                aria-labelledby={`etapa-${status}`}
                className={cn(
                  "grid grid-cols-1 content-start gap-3",
                  (selected ? status !== selected : total === 0) && "max-lg:hidden",
                )}
              >
                <h2 id={`etapa-${status}`} className="text-lg font-bold lg:min-h-14">
                  {statusLabels[status]}{" "}
                  <span className="font-normal text-muted-foreground">{total}</span>
                </h2>
                {total === 0 && <p className="text-sm text-muted-foreground">Nenhuma ordem.</p>}
                {orders.map((order) => (
                  <OrderCard key={order.number} order={order} />
                ))}
                {total > orders.length && (
                  <Link href={`/ordens?etapa=${status}`} className="py-2 font-medium text-primary underline">
                    Ver todas as {total}
                  </Link>
                )}
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function StageLink({ href, current, label }: { href: string; current: boolean; label: string }) {
  return (
    <Link
      href={href}
      aria-current={current ? "true" : undefined}
      className="flex h-11 items-center rounded-md border bg-card px-3 aria-[current=true]:border-primary aria-[current=true]:bg-primary aria-[current=true]:text-primary-foreground"
    >
      {label}
    </Link>
  );
}
