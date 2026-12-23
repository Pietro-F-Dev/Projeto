import { statusLabels } from "@bancada/backend/domain/labels";
import { orderStatuses } from "@bancada/backend/domain/order-status";
import { can } from "@bancada/backend/domain/permissions";
import { searchOrders } from "@bancada/backend/server/order-search";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { OrderList } from "@/components/order-card";
import { Button, buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { requireActor } from "@/lib/session";
import { cn } from "@/lib/utils";
import { OrderSearch } from "./search";

export const metadata: Metadata = { title: "Ordens" };

export default async function OrdersPage({ searchParams }: PageProps<"/ordens">) {
  const actor = await requireActor();
  const params = await searchParams;
  const status = orderStatuses.find((option) => option === params.etapa);
  const mine = params.minhas === "1";
  const { orders, page, pages } = await searchOrders(actor, {
    status,
    mine,
    page: params.pagina ? Number(params.pagina) : 1,
  });
  const pageLink = (target: number) =>
    `/ordens?${new URLSearchParams({
      ...(status && { etapa: status }),
      ...(mine && { minhas: "1" }),
      pagina: String(target),
    })}`;
  const canCreate = can(actor.role, "order.create");
  const outline = cn(buttonVariants({ variant: "outline" }), "h-11 px-4");

  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">Ordens</h1>
        {canCreate && (
          <Link href="/ordens/nova" className={cn(buttonVariants(), "h-11 px-5 text-base")}>
            Nova ordem
          </Link>
        )}
      </div>
      <OrderSearch
        hint={
          can(actor.role, "customer.viewContact")
            ? "Por cliente, telefone, aparelho ou número. Use #104 para ir direto à ordem 104."
            : "Por aparelho ou número. Use #104 para ir direto à ordem 104."
        }
      >
        <Form action="/ordens" className="flex flex-wrap items-end gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="etapa">Etapa</Label>
            <NativeSelect
              key={status}
              id="etapa"
              name="etapa"
              defaultValue={status ?? ""}
              className="[&_select]:h-11 [&_select]:text-base"
            >
              <NativeSelectOption value="">Todas</NativeSelectOption>
              {orderStatuses.map((option) => (
                <NativeSelectOption key={option} value={option}>
                  {statusLabels[option]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
          <label className="flex h-11 items-center gap-2">
            <input
              key={String(mine)}
              type="checkbox"
              name="minhas"
              value="1"
              defaultChecked={mine}
              className="size-5 accent-primary"
            />
            Só as minhas
          </label>
          <Button type="submit" variant="outline" className="h-11 px-4">
            Filtrar
          </Button>
        </Form>
        {orders.length === 0 ? (
          <p className="rounded-lg border border-dashed bg-card p-6">Nenhuma ordem por aqui.</p>
        ) : (
          <OrderList orders={orders} />
        )}
        {pages > 1 && (
          <nav aria-label="Páginas" className="flex flex-wrap items-center gap-3">
            {page > 1 && (
              <Link href={pageLink(page - 1)} className={outline}>
                Anterior
              </Link>
            )}
            <span>
              Página {page} de {pages}
            </span>
            {page < pages && (
              <Link href={pageLink(page + 1)} className={outline}>
                Próxima
              </Link>
            )}
          </nav>
        )}
      </OrderSearch>
    </div>
  );
}
