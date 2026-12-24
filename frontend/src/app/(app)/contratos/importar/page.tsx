import { can } from "@vigente/backend/domain/permissions";
import type { Metadata } from "next";
import { NoAccess } from "@/components/no-access";
import { requireActor } from "@/lib/session";
import { ImportForm } from "./import-form";

export const metadata: Metadata = { title: "Importar planilha" };

export default async function ImportPage() {
  const actor = await requireActor();
  if (!can(actor.role, "contract.manage")) return <NoAccess />;
  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="grid max-w-[65ch] gap-2">
        <h1 className="text-2xl font-semibold">Importar planilha</h1>
        <p className="text-muted-foreground">
          Cadastre vários contratos de uma vez. Você confere tudo antes de gravar.
        </p>
      </div>
      <ImportForm />
    </div>
  );
}
