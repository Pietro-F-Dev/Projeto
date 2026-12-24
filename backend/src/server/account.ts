import "server-only";
import { randomUUID } from "node:crypto";
import { isDemoUser } from "../domain/demo";
import { AppError } from "../domain/errors";
import type { Actor } from "../domain/permissions";
import type { Prisma } from "../generated/prisma/client";
import { assertCan, assertNotDemo } from "./actor";
import { auth, MIN_PASSWORD } from "./auth";
import { parseName } from "./companies";
import { prisma } from "./db";
import { releaseWork } from "./team";

const WINDOW_MS = 60_000;
const MAX_ATTEMPTS = 5;

function assertOwnAccount(userId: string): void {
  if (isDemoUser(userId))
    throw new AppError("FORBIDDEN", "Isto fica desativado na demonstração. Crie sua conta para usar.");
}

/** O limite do login não vale aqui, porque estas ações não passam por /api/auth. */
async function countAttempt(userId: string, now = Date.now()): Promise<void> {
  const start = BigInt(now - WINDOW_MS);
  const [{ count }] = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "rateLimit" AS r ("id", "key", "count", "lastRequest")
    VALUES (${randomUUID()}, ${`senha:${userId}`}, 1, ${BigInt(now)})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN r."lastRequest" < ${start} THEN 1 ELSE r."count" + 1 END,
      "lastRequest" = CASE WHEN r."lastRequest" < ${start} THEN EXCLUDED."lastRequest" ELSE r."lastRequest" END
    RETURNING "count"`;
  if (count > MAX_ATTEMPTS) throw new AppError("INVALID", "Muitas tentativas. Aguarde um minuto.");
}

async function checkPassword(userId: string, typed: string): Promise<void> {
  await countAttempt(userId);
  const account = await prisma.account.findFirst({ where: { userId, providerId: "credential" } });
  const { password } = await auth.$context;
  if (!account?.password || !(await password.verify({ hash: account.password, password: typed })))
    throw new AppError("INVALID", "A senha atual não confere.");
}

export async function renameUser(userId: string, name: string): Promise<void> {
  assertOwnAccount(userId);
  await prisma.user.update({ where: { id: userId }, data: { name: parseName(name) } });
}

/** As outras sessões caem: quem troca a senha pode estar expulsando alguém. */
export async function changePassword(
  userId: string,
  sessionToken: string,
  { current, next }: { current: string; next: string },
): Promise<void> {
  assertOwnAccount(userId);
  if (next.length < MIN_PASSWORD || next.length > 128)
    throw new AppError("INVALID", `A senha nova precisa ter de ${MIN_PASSWORD} a 128 caracteres.`);
  await checkPassword(userId, current);
  const { password } = await auth.$context;
  const hash = await password.hash(next);
  await prisma.$transaction([
    prisma.account.updateMany({ where: { userId, providerId: "credential" }, data: { password: hash } }),
    prisma.session.deleteMany({ where: { userId, token: { not: sessionToken } } }),
  ]);
}

/** Apaga a pessoa. Se ela escreveu no histórico de uma empresa que continua, sobra só um registro sem nome. */
async function eraseUser(tx: Prisma.TransactionClient, userId: string): Promise<void> {
  const { _count } = await tx.user.findUniqueOrThrow({
    where: { id: userId },
    select: {
      _count: {
        select: {
          invites: true, contractsCreated: true, contractsOwned: true, contractEvents: true, quotes: true,
          remindersCreated: true, remindersOwned: true, remindersDone: true,
        },
      },
    },
  });
  if (Object.values(_count).every((count) => count === 0)) {
    await tx.user.delete({ where: { id: userId } });
    return;
  }
  await tx.session.deleteMany({ where: { userId } });
  await tx.account.deleteMany({ where: { userId } });
  await tx.user.update({
    where: { id: userId },
    data: { name: "Conta excluída", email: `excluida-${randomUUID()}@conta.invalid`, image: null },
  });
}

export async function deleteAccount(userId: string, password: string): Promise<void> {
  assertOwnAccount(userId);
  await checkPassword(userId, password);
  await prisma.$transaction(async (tx) => {
    const membership = await tx.membership.findUnique({ where: { userId } });
    if (membership?.role === "ADMIN")
      throw new AppError("INVALID", "Você administra uma empresa. Exclua a empresa antes, na página Empresa.");
    if (membership) {
      await tx.membership.delete({ where: { userId } });
      await releaseWork(tx, membership.companyId, userId, userId);
    }
    await eraseUser(tx, userId);
  });
}

/** Contratos, histórico, lembretes, propostas, convites e vínculos saem em cascata. */
export async function deleteCompany(
  actor: Actor,
  { name, password, withAccount }: { name: string; password: string; withAccount: boolean },
): Promise<void> {
  assertCan(actor, "company.manage");
  assertNotDemo(actor);
  const company = await prisma.company.findUniqueOrThrow({ where: { id: actor.companyId } });
  if (name.trim() !== company.name)
    throw new AppError("INVALID", "O nome digitado não é igual ao da empresa. Nada foi excluído.");
  await checkPassword(actor.userId, password);
  await prisma.$transaction(async (tx) => {
    await tx.company.delete({ where: { id: company.id } });
    if (withAccount) await eraseUser(tx, actor.userId);
  });
}
