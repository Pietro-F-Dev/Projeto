import "server-only";
import { AppError } from "../domain/errors";
import type { Actor, Role } from "../domain/permissions";
import { assertCan, assertNotDemo } from "./actor";
import { isUniqueViolation } from "./companies";
import { assertRoom } from "./plans";
import { prisma } from "./db";
import { hashToken, newToken } from "./tokens";
import { requireId } from "./validation";

export type InviteRole = Exclude<Role, "ADMIN">;

const VALID_FOR_MS = 7 * 24 * 60 * 60 * 1000;

const available = (now: Date) => ({ acceptedAt: null, revokedAt: null, expiresAt: { gt: now } });

export function isInviteRole(value: unknown): value is InviteRole {
  return value === "GESTOR" || value === "LEITOR";
}

export async function createInvite(actor: Actor, role: InviteRole, now = new Date()) {
  assertCan(actor, "team.manage");
  assertNotDemo(actor);
  if (!isInviteRole(role)) throw new AppError("INVALID", "Escolha o papel da pessoa convidada.");
  const token = newToken();
  const { id, expiresAt } = await prisma.$transaction(async (tx) => {
    await assertRoom(tx, actor.companyId, "people", 1, now);
    return tx.invite.create({
      data: {
        companyId: actor.companyId,
        createdById: actor.userId,
        role,
        tokenHash: hashToken(token),
        expiresAt: new Date(now.getTime() + VALID_FOR_MS),
      },
    });
  });
  return { id, token, expiresAt };
}

export async function getInvite(token: string, now = new Date()) {
  const invite = await prisma.invite.findFirst({
    where: { tokenHash: hashToken(token), ...available(now) },
    select: { role: true, company: { select: { name: true } } },
  });
  return invite && { companyName: invite.company.name, role: invite.role as InviteRole };
}

export async function acceptInvite(userId: string, token: string, now = new Date()): Promise<Actor> {
  const tokenHash = hashToken(token);
  try {
    return await prisma.$transaction(async (tx) => {
      // Marcar antes de criar o vínculo: numa disputa, só uma pessoa consegue marcar.
      const { count } = await tx.invite.updateMany({
        where: { tokenHash, ...available(now) },
        data: { acceptedAt: now },
      });
      if (count !== 1)
        throw new AppError(
          "INVITE_UNAVAILABLE",
          "Este convite não está mais disponível. Peça um novo ao responsável pela empresa.",
        );
      const { companyId, role } = await tx.invite.findUniqueOrThrow({ where: { tokenHash } });
      await tx.membership.create({ data: { userId, companyId, role } });
      return { userId, companyId, role };
    });
  } catch (error) {
    if (isUniqueViolation(error))
      throw new AppError("ALREADY_MEMBER", "Sua conta já faz parte de uma empresa.");
    throw error;
  }
}

export async function listPendingInvites(actor: Actor, now = new Date()) {
  assertCan(actor, "team.manage");
  const invites = await prisma.invite.findMany({
    where: { companyId: actor.companyId, ...available(now) },
    select: { id: true, role: true, expiresAt: true },
    orderBy: { createdAt: "desc" },
  });
  return invites.map((invite) => ({ ...invite, role: invite.role as InviteRole }));
}

export async function revokeInvite(actor: Actor, id: string): Promise<void> {
  requireId(id);
  assertCan(actor, "team.manage");
  const { count } = await prisma.invite.updateMany({
    where: { id, companyId: actor.companyId, acceptedAt: null, revokedAt: null },
    data: { revokedAt: new Date() },
  });
  if (count === 0) throw new AppError("NOT_FOUND", "Este convite não existe mais.");
}
