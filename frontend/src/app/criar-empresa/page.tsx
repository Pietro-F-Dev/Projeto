import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { NarrowPage } from "@/components/narrow-page";
import { DeleteAccountForm } from "@/app/(app)/conta/forms";
import { SignOutButton } from "@/components/sign-out-button";
import { findActor } from "@vigente/backend/server/actor";
import { requireUser } from "@/lib/session";
import { CreateCompanyForm } from "./form";

export const metadata: Metadata = { title: "Criar empresa" };

export default async function CreateCompanyPage() {
  const user = await requireUser();
  if (await findActor(user.id)) redirect("/painel");
  return (
    <NarrowPage
      title="Crie sua empresa"
      intro="Você ainda não faz parte de uma empresa. Crie a sua ou abra o link de convite que recebeu."
    >
      <CreateCompanyForm />
      <div className="text-sm">
        Conectado como {user.email}. <SignOutButton />
      </div>
      <details className="text-sm">
        <summary className="w-fit cursor-pointer py-2 text-muted-foreground hover:text-foreground">Excluir minha conta</summary>
        <div className="pt-4"><DeleteAccountForm /></div>
      </details>
    </NarrowPage>
  );
}
