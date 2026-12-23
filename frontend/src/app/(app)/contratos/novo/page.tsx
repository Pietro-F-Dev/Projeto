import { can } from "@vigente/backend/domain/permissions";
import { listAssignees } from "@vigente/backend/server/team";
import type { Metadata } from "next";
import { NoAccess } from "@/components/no-access";
import { requireActor } from "@/lib/session";
import { ContractForm } from "../contract-form";

export const metadata: Metadata = { title: "Novo contrato" };

export default async function NewContractPage() {
  const actor = await requireActor();
  if (!can(actor.role, "contract.manage")) return <NoAccess />;
  return (
    <div className="grid max-w-2xl grid-cols-1 gap-6">
      <h1 className="text-2xl font-semibold">Novo contrato</h1>
      <ContractForm people={await listAssignees(actor)} />
    </div>
  );
}
