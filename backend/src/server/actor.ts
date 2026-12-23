import "server-only";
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
