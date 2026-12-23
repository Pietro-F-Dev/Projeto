import { can } from "@bancada/backend/domain/permissions";
import { AppError } from "@bancada/backend/domain/errors";
import { getOrder } from "@bancada/backend/server/orders";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NoAccess } from "@/components/no-access";
import { requireActor } from "@/lib/session";
import { NewOrderForm } from "./form";

export const metadata: Metadata = { title: "Nova ordem" };

export default async function NewOrderPage({ searchParams }: PageProps<"/ordens/nova">) {
  const actor = await requireActor();
  if (!can(actor.role, "order.create")) return <NoAccess />;

  const { garantia } = await searchParams;
  const original = garantia
    ? await getOrder(actor, Number(garantia)).catch((error) => {
        if (error instanceof AppError) notFound();
        throw error;
      })
    : null;

  return (
    <div className="grid max-w-2xl grid-cols-1 gap-6">
      <h1 className="text-3xl font-bold">{original ? "Retorno em garantia" : "Nova ordem"}</h1>
      <NewOrderForm
        warranty={
          original?.customer.id && original.customer.contact
            ? {
                number: original.number,
                customer: {
                  id: original.customer.id,
                  name: original.customer.name,
                  phone: original.customer.contact.phone,
                },
                device: original.device,
              }
            : undefined
        }
      />
    </div>
  );
}
