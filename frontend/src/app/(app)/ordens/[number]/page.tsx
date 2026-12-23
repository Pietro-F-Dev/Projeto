import { AppError } from "@bancada/backend/domain/errors";
import { statusLabels } from "@bancada/backend/domain/labels";
import { isFinal } from "@bancada/backend/domain/order-status";
import { can } from "@bancada/backend/domain/permissions";
import { formatPhone } from "@bancada/backend/domain/phone";
import { getOrder, listAssignees, type OrderDetail } from "@bancada/backend/server/orders";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDateTime } from "@/lib/dates";
import { requireActor } from "@/lib/session";
import { cn } from "@/lib/utils";
import { AssignForm, DiagnosisForm, NoteForm, StatusActions } from "./panels";

export async function generateMetadata({ params }: PageProps<"/ordens/[number]">): Promise<Metadata> {
  return { title: `Ordem nº ${(await params).number}` };
}

const card = "grid grid-cols-1 content-start gap-5 rounded-lg border bg-card p-5";

export default async function OrderPage({ params }: PageProps<"/ordens/[number]">) {
  const actor = await requireActor();
  const number = Number((await params).number);
  const [order, people] = await Promise.all([
    getOrder(actor, number).catch((error) => {
      if (error instanceof AppError && error.code === "NOT_FOUND") notFound();
      throw error;
    }),
    listAssignees(actor),
  ]);
  const { device, customer } = order;
  const closed = isFinal(order.status);

  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold">Ordem nº {order.number}</h1>
          <StatusBadge status={order.status} />
        </div>
        <p className="text-lg wrap-anywhere">
          {device.type} {device.brand} {device.model}
        </p>
        {order.warrantyOfNumber && (
          <p>
            Retorno em garantia da{" "}
            <Link href={`/ordens/${order.warrantyOfNumber}`} className="font-medium text-primary underline">
              ordem nº {order.warrantyOfNumber}
            </Link>
          </p>
        )}
      </div>

      <StatusActions key={order.status} number={number} version={order.version} actions={order.actions} />
      {order.status === "EM_ANALISE" && (
        <p className="text-sm text-muted-foreground">O orçamento chega na próxima fase do projeto.</p>
      )}
      {order.status === "ENTREGUE" && can(actor.role, "order.create") && (
        <Link
          href={`/ordens/nova?garantia=${number}`}
          className={cn(buttonVariants({ variant: "outline" }), "h-11 justify-self-start px-4 text-base")}
        >
          Abrir retorno em garantia
        </Link>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className={card}>
          <h2 className="text-xl font-bold">Entrada</h2>
          <dl className="grid gap-3 [&_dd]:whitespace-pre-wrap [&_dd]:wrap-anywhere [&_dt]:text-sm [&_dt]:text-muted-foreground">
            <Item label="Cliente">{customer.name}</Item>
            {customer.contact && (
              <Item label="Contato">
                <a href={`tel:+55${customer.contact.phone}`} className="text-primary underline">
                  {formatPhone(customer.contact.phone)}
                </a>
                {customer.contact.email && ` · ${customer.contact.email}`}
              </Item>
            )}
            <Item label="Defeito relatado">{order.issue}</Item>
            {order.accessories && <Item label="Acessórios entregues">{order.accessories}</Item>}
            {device.serial && <Item label="Número de série">{device.serial}</Item>}
            <Item label="Aberta em">{formatDateTime(order.createdAt)}</Item>
          </dl>
        </section>

        <section className={card}>
          <h2 className="text-xl font-bold">Trabalho</h2>
          {closed ? (
            <dl className="grid gap-3 [&_dd]:whitespace-pre-wrap [&_dd]:wrap-anywhere [&_dt]:text-sm [&_dt]:text-muted-foreground">
              <Item label="Responsável">{order.assignee?.name ?? "Ninguém"}</Item>
              <Item label="Diagnóstico">{order.diagnosis ?? "Sem diagnóstico"}</Item>
            </dl>
          ) : (
            <>
              <AssignForm
                number={number}
                version={order.version}
                assigneeId={order.assignee?.id ?? null}
                people={people}
              />
              <DiagnosisForm number={number} version={order.version} diagnosis={order.diagnosis ?? ""} />
            </>
          )}
        </section>
      </div>

      <section className={card}>
        <h2 className="text-xl font-bold">Histórico</h2>
        <NoteForm number={number} />
        <ul aria-label="Histórico" className="divide-y border-t">
          {order.events.map((event) => (
            <li key={event.id} className="grid gap-1 py-3">
              <p className="font-medium wrap-anywhere">{describe(event)}</p>
              {event.text && event.type !== "RESPONSAVEL" && (
                <p className="whitespace-pre-wrap wrap-anywhere">{event.text}</p>
              )}
              <p className="text-sm text-muted-foreground">
                {event.authorName} · {formatDateTime(event.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      </section>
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

function describe(event: OrderDetail["events"][number]): string {
  switch (event.type) {
    case "ABERTA":
      return "Ordem aberta";
    case "ETAPA":
      return `${event.from ? statusLabels[event.from] : ""} → ${event.to ? statusLabels[event.to] : ""}`;
    case "RESPONSAVEL":
      return event.text ? `Responsável: ${event.text}` : "Ficou sem responsável";
    case "DIAGNOSTICO":
      return "Diagnóstico atualizado";
    case "NOTA":
      return "Nota interna";
  }
}
