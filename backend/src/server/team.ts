import "server-only";
import { AppError } from "../domain/errors";
import type { Actor } from "../domain/permissions";
import { assertCan } from "./actor";
import { prisma } from "./db";

export async function listTeam(actor: Actor) {
  assertCan(actor, "team.manage");
  const members = await prisma.membership.findMany({
    where: { companyId: actor.companyId },
    select: { userId: true, role: true, user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });
  return members.map(({ userId, role, user }) => ({ userId, role, ...user }));
}

/** Apaga só o vínculo. A conta fica, para o histórico das ordens continuar com o nome. */
export async function removeMember(actor: Actor, userId: string): Promise<void> {
  assertCan(actor, "team.manage");
  if (userId === actor.userId) throw new AppError("INVALID", "O dono não pode ser removido.");
  const { count } = await prisma.membership.deleteMany({
    where: { userId, companyId: actor.companyId, role: { not: "DONO" } },
  });
  if (count === 0) throw new AppError("NOT_FOUND", "Esta pessoa não faz mais parte da equipe.");
}
