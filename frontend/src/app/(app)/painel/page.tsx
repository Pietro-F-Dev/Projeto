import type { Metadata } from "next";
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
      <p className="rounded-lg border border-dashed bg-card p-6">As ordens de serviço aparecerão aqui.</p>
    </div>
  );
}
