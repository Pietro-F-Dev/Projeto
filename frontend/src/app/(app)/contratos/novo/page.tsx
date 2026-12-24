import { can } from "@vigente/backend/domain/permissions";
import { listAssignees } from "@vigente/backend/server/team";
import type { Metadata } from "next";
import { NoAccess } from "@/components/no-access";
import { PageHeader } from "@/components/page-header";
import { requireActor } from "@/lib/session";
import { ContractForm } from "../contract-form";

export const metadata: Metadata = { title: "Novo contrato" };

export default async function NewContractPage() {
  const actor = await requireActor();
  if (!can(actor.role, "contract.manage")) return <NoAccess />;
  return (
    <div className="page-in grid grid-cols-1 gap-8">
      <PageHeader title="Novo contrato" intro="Com o fim e os dias de aviso, o sistema calcula a data limite." />
      <ContractForm people={await listAssignees(actor)} />
    </div>
  );
}
