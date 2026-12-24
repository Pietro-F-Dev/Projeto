import { can } from "@vigente/backend/domain/permissions";
import type { Metadata } from "next";
import { NoAccess } from "@/components/no-access";
import { PageHeader } from "@/components/page-header";
import { requireActor } from "@/lib/session";
import { ImportForm } from "./import-form";

export const metadata: Metadata = { title: "Importar planilha" };

export default async function ImportPage() {
  const actor = await requireActor();
  if (!can(actor.role, "contract.manage")) return <NoAccess />;
  return (
    <div className="page-in grid grid-cols-1 gap-8">
      <PageHeader title="Importar planilha" intro="Cadastre vários contratos de uma vez. Você confere tudo antes de gravar." />
      <ImportForm />
    </div>
  );
}
