import "server-only";
import { AppError } from "../domain/errors";
import type { Actor } from "../domain/permissions";
import type { Prisma } from "../generated/prisma/client";
import { assertCan, assertNotDemo } from "./actor";
import { prisma } from "./db";
import { requireId } from "./validation";

export async function listTeam(actor: Actor) {
  assertCan(actor, "team.manage");
  const members = await prisma.membership.findMany({
    where: { companyId: actor.companyId },
    select: { userId: true, role: true, user: { select: { name: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });
  return members.map(({ userId, role, user }) => ({ userId, role, ...user }));
}

/** Quem saiu não pode continuar responsável por nada. */
export async function releaseWork(tx: Prisma.TransactionClient, companyId: string, userId: string, authorId: string) {
  // Contratos não podem ficar com alguém que não tem mais acesso.
  const owned = await tx.contract.updateManyAndReturn({
    where: { companyId, ownerId: userId },
    data: { ownerId: null, version: { increment: 1 } },
    select: { id: true },
  });
  // Os lembretes abertos passam a valer para toda a equipe.
  await tx.reminder.updateMany({ where: { companyId, assigneeId: userId, doneAt: null }, data: { assigneeId: null } });
  await tx.contractEvent.createMany({
    data: owned.map(({ id }) => ({
      companyId,
      contractId: id,
      type: "EDITADO" as const,
      text: "Responsável saiu da equipe",
      authorId,
    })),
  });
}

/** Apaga só o vínculo. A conta fica, para o histórico dos contratos continuar com o nome. */
export async function removeMember(actor: Actor, userId: string): Promise<void> {
  requireId(userId);
  assertCan(actor, "team.manage");
  assertNotDemo(actor);
  if (userId === actor.userId) throw new AppError("INVALID", "O administrador não pode ser removido.");
  const { companyId } = actor;
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.membership.deleteMany({
      where: { userId, companyId, role: { not: "ADMIN" } },
    });
    if (count === 0) throw new AppError("NOT_FOUND", "Esta pessoa não faz mais parte da equipe.");
    await releaseWork(tx, companyId, userId, actor.userId);
  });
}

/** Só nomes: qualquer pessoa da equipe pode ver, ao contrário da página Equipe. */
export async function listAssignees(actor: Actor) {
  const members = await prisma.membership.findMany({
    where: { companyId: actor.companyId },
    select: { user: { select: { id: true, name: true } } },
    orderBy: { user: { name: "asc" } },
  });
  return members.map((member) => member.user);
}
