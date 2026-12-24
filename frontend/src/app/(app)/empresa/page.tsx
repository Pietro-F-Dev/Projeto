import type { Metadata } from "next";
import { DEMO_COMPANY_ID } from "@vigente/backend/domain/demo";
import { Fold } from "@/components/fold";
import { NoAccess } from "@/components/no-access";
import { PageHeader } from "@/components/page-header";
import { can } from "@vigente/backend/domain/permissions";
import { requireActor } from "@/lib/session";
import { getCompany } from "@vigente/backend/server/companies";
import { getPlanUsage } from "@vigente/backend/server/plans";
import { PlanSection } from "./plan";
import { CompanyForm, DeleteCompanyForm } from "./form";

export const metadata: Metadata = { title: "Empresa" };

export default async function CompanyPage() {
  const actor = await requireActor();
  if (!can(actor.role, "company.manage")) return <NoAccess />;
  const [company, { plan, ...usage }] = await Promise.all([getCompany(actor), getPlanUsage(actor)]);
  return (
    <div className="page-in grid grid-cols-1 gap-8">
      <PageHeader title="Dados da empresa" intro="O nome aparece no topo de todas as telas da equipe." />
      <CompanyForm name={company.name} phone={company.phone ?? ""} />
      <PlanSection plan={plan} usage={usage} locked={actor.companyId === DEMO_COMPANY_ID} />
      {actor.companyId !== DEMO_COMPANY_ID && (
        <Fold title="Excluir a empresa">
          <p className="max-w-[65ch]">
            Apaga os contratos, o histórico, os lembretes e o acesso de toda a equipe. Não dá para desfazer. Antes,{" "}
            <a href="/relatorios/exportar" className="font-medium text-primary underline underline-offset-4">baixe a planilha</a>{" "}
            com os seus contratos.
          </p>
          <DeleteCompanyForm name={company.name} />
        </Fold>
      )}
    </div>
  );
}
