import "server-only";
import { DEMO_COMPANY_ID } from "../domain/demo";
import { AppError } from "../domain/errors";
import { can, type Actor, type Permission } from "../domain/permissions";
import { prisma } from "./db";

export async function findActor(userId: string): Promise<Actor | null> {
  return prisma.membership.findUnique({
    where: { userId },
    select: { userId: true, companyId: true, role: true },
  });
}

export function assertCan(actor: Actor, permission: Permission): void {
  if (!can(actor.role, permission))
    throw new AppError("FORBIDDEN", "Você não tem permissão para fazer isso.");
}

/** Na demonstração, todos usam a mesma empresa: equipe e dados dela não podem mudar. */
export function assertNotDemo(actor: Actor): void {
  if (actor.companyId === DEMO_COMPANY_ID)
    throw new AppError("FORBIDDEN", "Isto fica desativado na demonstração. Crie sua conta para usar.");
}
