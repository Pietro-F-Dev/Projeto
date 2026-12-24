import { DEMO_COMPANY_ID } from "@vigente/backend/domain/demo";
import type { Metadata } from "next";
import Link from "next/link";
import { Fold } from "@/components/fold";
import { PageHeader } from "@/components/page-header";
import { Panel } from "@/components/panel";
import { requireActor, requireUser } from "@/lib/session";
import { DeleteAccountForm, NameForm, PasswordForm } from "./forms";

export const metadata: Metadata = { title: "Minha conta" };

export default async function AccountPage() {
  const actor = await requireActor();
  const user = await requireUser();
  return (
    <div className="page-in grid grid-cols-1 gap-8">
      <PageHeader title="Minha conta" intro={user.email} />
      {actor.companyId === DEMO_COMPANY_ID ? (
        <p className="rounded-xl bg-card p-5 sm:p-6">
          Na demonstração, a conta é a mesma para todos os visitantes e não pode ser alterada.{" "}
          <Link href="/cadastrar" className="font-medium text-primary underline underline-offset-4">Crie a sua</Link> para usar esta página.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            <Panel>
              <h2 className="mb-5 text-lg font-semibold">Nome</h2>
              <NameForm name={user.name} />
            </Panel>
            <Panel>
              <h2 className="mb-5 text-lg font-semibold">Senha</h2>
              <PasswordForm />
            </Panel>
          </div>
          <Fold title="Excluir minha conta">
            {actor.role === "ADMIN" ? (
              <p className="max-w-[65ch]">
                Você administra uma empresa. Para sair, abra a página{" "}
                <Link href="/empresa" className="font-medium text-primary underline underline-offset-4">Empresa</Link>{" "}
                e exclua a empresa e a conta juntas.
              </p>
            ) : (
              <>
                <p className="max-w-[65ch]">
                  Apaga seu nome, e-mail e acesso. O que você registrou nos contratos continua com a empresa, como “Conta
                  excluída”. Não dá para desfazer.
                </p>
                <div className="max-w-xl rounded-xl bg-card p-5 sm:p-6"><DeleteAccountForm /></div>
              </>
            )}
          </Fold>
        </>
      )}
    </div>
  );
}
