import type { Metadata } from "next";
import { NoAccess } from "@/components/no-access";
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
    <div className="grid gap-6">
      <h1 className="text-2xl font-semibold">Dados da empresa</h1>
      <CompanyForm name={company.name} phone={company.phone ?? ""} />
    </div>
  );
}
