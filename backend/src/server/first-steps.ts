import "server-only";
import { DEMO_COMPANY_ID } from "../domain/demo";
import { can, type Actor } from "../domain/permissions";
import { prisma } from "./db";

export type FirstStep = { id: "contract" | "team" | "calendar"; done: boolean };

/** O que falta para aproveitar o sistema. Vem do uso, então não há nada para marcar. */
export async function getFirstSteps(actor: Actor): Promise<FirstStep[]> {
  if (!can(actor.role, "contract.manage") || actor.companyId === DEMO_COMPANY_ID) return [];
  const { companyId, userId } = actor;
  const [contracts, members, invites, membership] = await Promise.all([
    prisma.contract.count({ where: { companyId } }),
    prisma.membership.count({ where: { companyId } }),
    prisma.invite.count({ where: { companyId } }),
    prisma.membership.findUniqueOrThrow({ where: { userId }, select: { calendarTokenHash: true } }),
  ]);
  return [
    { id: "contract", done: contracts > 0 },
    ...(can(actor.role, "team.manage") ? [{ id: "team" as const, done: members > 1 || invites > 0 }] : []),
    { id: "calendar", done: membership.calendarTokenHash !== null },
  ];
}
