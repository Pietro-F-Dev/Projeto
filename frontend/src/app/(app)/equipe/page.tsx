import type { Metadata } from "next";
import { NoAccess } from "@/components/no-access";
import { roleLabels } from "@vigente/backend/domain/labels";
import { PageHeader } from "@/components/page-header";
import { PersonBadge } from "@/components/person-badge";
import { can } from "@vigente/backend/domain/permissions";
import { requireActor } from "@/lib/session";
import { listPendingInvites } from "@vigente/backend/server/invites";
import { listTeam } from "@vigente/backend/server/team";
import { removeMemberAction, revokeInviteAction } from "./actions";
import { ConfirmButton } from "@/components/confirm-button";
import { InviteForm } from "./invite-form";

export const metadata: Metadata = { title: "Equipe" };

const dateFormat = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

const list = "divide-y rounded-xl bg-card";
const row = "flex items-center justify-between gap-4 p-4";

export default async function TeamPage() {
  const actor = await requireActor();
  if (!can(actor.role, "team.manage")) return <NoAccess />;
  const [team, invites] = await Promise.all([listTeam(actor), listPendingInvites(actor)]);

  return (
    <div className="page-in grid grid-cols-1 gap-8">
      <PageHeader title="Equipe" intro="Quem acessa os contratos, e com que papel." />
      <section>
        <ul className={list}>
          {team.map((member) => (
            <li key={member.userId} className={row}>
              <PersonBadge name={member.name} role={member.role} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{member.name}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {roleLabels[member.role]}, {member.email}
                </p>
              </div>
              {member.role !== "ADMIN" && (
                <ConfirmButton
                  action={removeMemberAction.bind(null, member.userId)}
                  question={`Remover ${member.name} da equipe? O acesso termina na hora.`}
                  label="Remover"
                  description={`Remover ${member.name}`}
                />
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="grid grid-cols-1 gap-5 rounded-xl bg-mint p-5 sm:p-6">
        <div className="grid gap-1">
          <h2 className="text-lg font-semibold">Convidar alguém</h2>
          <p className="text-muted-foreground">
            Crie um link e envie por onde preferir. Ele vale por 7 dias e serve para uma pessoa.
          </p>
        </div>
        <InviteForm />
      </section>

      {invites.length > 0 && (
        <section className="grid grid-cols-1 gap-4">
          <h2 className="text-lg font-semibold">Convites pendentes</h2>
          <ul className={list}>
            {invites.map((invite) => (
              <li key={invite.id} className={row}>
                <div>
                  <p className="font-medium">{roleLabels[invite.role]}</p>
                  <p className="text-sm text-muted-foreground">
                    Vale até {dateFormat.format(invite.expiresAt)}
                  </p>
                </div>
                <ConfirmButton
                  action={revokeInviteAction.bind(null, invite.id)}
                  question="Revogar este convite? O link deixa de funcionar."
                  label="Revogar"
                  description={`Revogar convite de ${roleLabels[invite.role].toLowerCase()}`}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
