import "server-only";
import { AppError } from "../domain/errors";
import { isFinal, orderStatuses } from "../domain/order-status";
import type { Actor } from "../domain/permissions";
import { assertCan, assertNotDemo } from "./actor";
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
  assertNotDemo(actor);
  if (userId === actor.userId) throw new AppError("INVALID", "O dono não pode ser removido.");
  const { companyId } = actor;
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.membership.deleteMany({
      where: { userId, companyId, role: { not: "DONO" } },
    });
    if (count === 0) throw new AppError("NOT_FOUND", "Esta pessoa não faz mais parte da equipe.");
    // Ordens em andamento não podem ficar com alguém que não tem mais acesso.
    const open = await tx.order.updateManyAndReturn({
      where: { companyId, assigneeId: userId, status: { in: orderStatuses.filter((s) => !isFinal(s)) } },
      data: { assigneeId: null, version: { increment: 1 } },
      select: { id: true },
    });
    await tx.orderEvent.createMany({
      data: open.map(({ id }) => ({
        companyId,
        orderId: id,
        type: "RESPONSAVEL" as const,
        authorId: actor.userId,
      })),
    });
  });
}
