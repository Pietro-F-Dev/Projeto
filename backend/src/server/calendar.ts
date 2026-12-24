import "server-only";
import { toIcs } from "../domain/calendar";
import { formatPlainDate, todayInSaoPaulo } from "../domain/dates";
import type { Actor } from "../domain/permissions";
import { assertNotDemo } from "./actor";
import { toDate, toPlain } from "./contracts";
import { prisma } from "./db";
import { hashToken, newToken } from "./tokens";

/** Datas limite dos contratos que ainda correm. Sem valores: o link pode ser aberto sem login. */
async function buildCalendar(companyId: string, site: string, now: Date): Promise<string> {
  const contracts = await prisma.contract.findMany({
    where: { companyId, decision: { not: "ENCERRAR" }, endsOn: { gte: toDate(todayInSaoPaulo(now)) } },
    select: { id: true, title: true, supplier: true, endsOn: true, decideBy: true, autoRenews: true, version: true },
    orderBy: [{ decideBy: "asc" }, { id: "asc" }],
  });
  return toIcs(
    contracts.map(({ id, title, supplier, endsOn, decideBy, autoRenews, version }) => ({
      uid: id,
      sequence: version,
      date: toPlain(decideBy),
      title: `Decidir: ${title}`,
      description: [
        `Último dia para avisar ${supplier}.`,
        `${autoRenews ? "Renova sozinho" : "Termina"} em ${formatPlainDate(toPlain(endsOn))}.`,
        `${site}/contratos/${id}`,
      ].join("\n"),
    })),
    now,
  );
}

export const exportCalendar = (actor: Actor, site: string, now = new Date()) =>
  buildCalendar(actor.companyId, site, now);

/** Cria o link da pessoa. O anterior para de funcionar. */
export async function createCalendarLink(actor: Actor): Promise<{ token: string }> {
  assertNotDemo(actor);
  const token = newToken();
  await prisma.membership.updateMany({
    where: { userId: actor.userId, companyId: actor.companyId },
    data: { calendarTokenHash: hashToken(token) },
  });
  return { token };
}

export async function revokeCalendarLink(actor: Actor): Promise<void> {
  assertNotDemo(actor);
  await prisma.membership.updateMany({
    where: { userId: actor.userId, companyId: actor.companyId },
    data: { calendarTokenHash: null },
  });
}

export async function hasCalendarLink(actor: Actor): Promise<boolean> {
  const count = await prisma.membership.count({
    where: { userId: actor.userId, companyId: actor.companyId, calendarTokenHash: { not: null } },
  });
  return count > 0;
}

/** O código fica no vínculo com a empresa: quem sai da equipe perde o link junto. */
export async function getCalendarFeed(token: string, site: string, now = new Date()): Promise<string | null> {
  const member = await prisma.membership.findUnique({
    where: { calendarTokenHash: hashToken(token) },
    select: { companyId: true },
  });
  return member && buildCalendar(member.companyId, site, now);
}
