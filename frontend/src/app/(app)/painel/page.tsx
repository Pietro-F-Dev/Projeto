import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { can } from "@bancada/backend/domain/permissions";
import { roleLabels } from "@bancada/backend/domain/labels";
import { requireActor } from "@/lib/session";
import { getCompany } from "@bancada/backend/server/companies";

export const metadata: Metadata = { title: "Painel" };

export default async function DashboardPage() {
  const actor = await requireActor();
  const company = await getCompany(actor);
  return (
    <div className="grid gap-6">
      <div className="grid gap-1">
        <h1 className="text-3xl font-bold wrap-anywhere">{company.name}</h1>
        <p className="text-muted-foreground">Seu papel: {roleLabels[actor.role]}</p>
      </div>
      {can(actor.role, "order.create") && (
        <Link href="/ordens/nova" className={cn(buttonVariants(), "h-11 justify-self-start px-5 text-base")}>
          Nova ordem
        </Link>
      )}
      <p className="rounded-lg border border-dashed bg-card p-6">As ordens de serviço aparecerão aqui.</p>
    </div>
  );
}
