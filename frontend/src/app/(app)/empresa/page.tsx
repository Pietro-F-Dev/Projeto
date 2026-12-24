import type { Metadata } from "next";
import { NoAccess } from "@/components/no-access";
import { PageHeader } from "@/components/page-header";
import { can } from "@vigente/backend/domain/permissions";
import { requireActor } from "@/lib/session";
import { getCompany } from "@vigente/backend/server/companies";
import { CompanyForm } from "./form";

export const metadata: Metadata = { title: "Empresa" };

export default async function CompanyPage() {
  const actor = await requireActor();
  if (!can(actor.role, "company.manage")) return <NoAccess />;
  const company = await getCompany(actor);
  return (
    <div className="page-in grid grid-cols-1 gap-8">
      <PageHeader title="Dados da empresa" intro="O nome aparece no topo de todas as telas da equipe." />
      <CompanyForm name={company.name} phone={company.phone ?? ""} />
    </div>
  );
}
