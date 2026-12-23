import type { Metadata } from "next";
import Link from "next/link";
import { SignInForm, SignUpForm } from "@/components/auth-forms";
import { NarrowPage } from "@/components/narrow-page";
import { SignOutButton } from "@/components/sign-out-button";
import { roleLabels } from "@vigente/backend/domain/labels";
import { findActor } from "@vigente/backend/server/actor";
import { getSessionUser } from "@/lib/session";
import { getInvite } from "@vigente/backend/server/invites";
import { AcceptInviteForm } from "./form";

// O endereço contém o código do convite: não deve vazar para buscadores nem outros sites.
export const metadata: Metadata = {
  title: "Convite",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default async function InvitePage({ params, searchParams }: PageProps<"/convite/[token]">) {
  const { token } = await params;
  const user = await getSessionUser();
  if (user && (await findActor(user.id)))
    return (
      <NarrowPage title="Você já tem uma empresa" intro="Sua conta já faz parte de uma empresa.">
        <Link href="/painel" className="font-medium text-primary underline">
          Ir para o painel
        </Link>
      </NarrowPage>
    );

  const invite = await getInvite(token);
  if (!invite)
    return (
      <NarrowPage
        title="Convite indisponível"
        intro="Este convite não está mais disponível. Peça um novo ao responsável pela empresa."
      />
    );

  const intro = `Você foi convidado para participar como ${roleLabels[invite.role].toLowerCase()}.`;
  if (user)
    return (
      <NarrowPage title={`Entre na ${invite.companyName}`} intro={intro}>
        <AcceptInviteForm token={token} />
        <div className="text-sm">
          Conectado como {user.email}. <SignOutButton />
        </div>
      </NarrowPage>
    );

  const path = `/convite/${encodeURIComponent(token)}`;
  if ("entrar" in (await searchParams))
    return (
      <NarrowPage title={`Entre na ${invite.companyName}`} intro={`${intro} Entre na sua conta para continuar.`}>
        <SignInForm redirectTo={path} />
        <p className="text-sm">
          Ainda não tem conta?{" "}
          <Link href={path} className="font-medium text-primary underline">
            Criar conta
          </Link>
        </p>
      </NarrowPage>
    );

  return (
    <NarrowPage title={`Entre na ${invite.companyName}`} intro={`${intro} Crie sua conta para continuar.`}>
      <SignUpForm redirectTo={path} />
      <p className="text-sm">
        Já tem conta?{" "}
        <Link href={`${path}?entrar`} className="font-medium text-primary underline">
          Entre
        </Link>
      </p>
    </NarrowPage>
  );
}
