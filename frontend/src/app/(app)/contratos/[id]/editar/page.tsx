import { moneyInput } from "@vigente/backend/domain/money";
import { can } from "@vigente/backend/domain/permissions";
import { listAssignees } from "@vigente/backend/server/team";
import type { Metadata } from "next";
import { NoAccess } from "@/components/no-access";
import { PageHeader } from "@/components/page-header";
import { describeEvent } from "@/lib/events";
import { requireActor } from "@/lib/session";
import { ContractForm } from "../../contract-form";
import { loadContract } from "../../load";

export const metadata: Metadata = { title: "Editar contrato" };

export default async function EditContractPage({ params }: PageProps<"/contratos/[id]/editar">) {
  const actor = await requireActor();
  if (!can(actor.role, "contract.manage")) return <NoAccess />;
  const [contract, people] = await Promise.all([loadContract(actor, (await params).id), listAssignees(actor)]);
  const lastChange = contract.events.find((event) => event.type !== "NOTA");
  if (contract.situation === "ENCERRADO") return <p>Este contrato já foi encerrado e não pode ser editado.</p>;
  return (
    <div className="page-in grid grid-cols-1 gap-8">
      <PageHeader title="Editar contrato" intro={contract.title} />
      <ContractForm
        people={people}
        contract={{
          id: contract.id,
          version: contract.version,
          lastChange: lastChange ? describeEvent(lastChange) : "",
          values: {
            title: contract.title,
            supplier: contract.supplier,
            category: contract.category,
            amount: contract.money?.amountCents != null ? moneyInput(contract.money.amountCents) : "",
            billing: contract.billing,
            adjustBy: contract.adjustBy ?? "",
            adjustPercent: contract.adjustPercent === null ? "" : moneyInput(contract.adjustPercent),
            startsOn: contract.startsOn,
            endsOn: contract.endsOn,
            noticeDays: contract.noticeDays,
            autoRenews: contract.autoRenews,
            ownerId: contract.owner?.id ?? "",
            documentUrl: contract.money?.documentUrl ?? "",
            notes: contract.notes ?? "",
          },
        }}
      />
    </div>
  );
}
