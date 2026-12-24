import "server-only";
import { createHmac, randomUUID } from "node:crypto";
import { decideBy } from "../domain/contract";
import { addDays, addMonths, calendarDaysBetween, formatPlainDate, todayInSaoPaulo } from "../domain/dates";
import { DEMO_COMPANY_ID, demoPeople } from "../domain/demo";
import { AppError } from "../domain/errors";
import type { Role } from "../domain/permissions";
import { searchable } from "../domain/text";
import type { Prisma } from "../generated/prisma/client";
import { auth } from "./auth";
import { toDate } from "./contracts";
import { prisma } from "./db";
import { limitPerMinute, oldLimits } from "./rate-limit";
import { demoContracts } from "./demo-data";

const MAX_ENTRIES_PER_MINUTE = 300;
const MAX_ENTRIES_PER_VISITOR = 10;
const DAY_MS = 24 * 60 * 60 * 1000;
const demoUserIds = Object.values(demoPeople).map((person) => person.id);

/** Ninguém digita esta senha: ela sai do segredo do servidor e só existe para abrir a sessão. */
async function demoPassword() {
  const { secret } = await auth.$context;
  return createHmac("sha256", secret).update("conta de demonstração").digest("hex");
}

function buildContracts(now: Date) {
  const today = todayInSaoPaulo(now);
  const contracts: Prisma.ContractCreateManyInput[] = [];
  const periods: Prisma.ContractPeriodCreateManyInput[] = [];
  const events: Prisma.ContractEventCreateManyInput[] = [];
  const reminders: Prisma.ReminderCreateManyInput[] = [];
  const quotes: Prisma.QuoteCreateManyInput[] = [];

  for (const row of demoContracts) {
    const id = randomUUID();
    const authorId = demoPeople[row.owner ?? "GESTOR"].id;
    const endsOn = addDays(today, row.endsIn);
    // Períodos de um ano, contados do fim para trás.
    const startsOn = addDays(addMonths(endsOn, -12), 1);
    const cents = (reais: number) => Math.round(reais * 100);
    const event = (type: Prisma.ContractEventCreateManyInput["type"], daysAgo: number, text?: string) =>
      events.push({
        companyId: DEMO_COMPANY_ID,
        contractId: id,
        type,
        text,
        authorId,
        // Nunca no futuro.
        createdAt: new Date(now.getTime() - daysAgo * DAY_MS - 60 * 60 * 1000),
      });

    const age = 365 - row.endsIn;
    if (row.previousAmount) {
      const previousEnd = addDays(startsOn, -1);
      periods.push({
        contractId: id,
        startsOn: toDate(addDays(addMonths(previousEnd, -12), 1)),
        endsOn: toDate(previousEnd),
        amountCents: cents(row.previousAmount),
        billing: row.billing,
      });
      event("CRIADO", age + 365);
      event("RENOVADO", age + 20, `Novo fim: ${formatPlainDate(endsOn)}. Valor reajustado.`);
    } else event("CRIADO", age);
    if (row.renegotiating) event("RENEGOCIACAO", 4, row.renegotiating);
    if (row.ending) event("ENCERRAMENTO", Math.max(8, 35 - row.endsIn), row.ending);
    if (row.note) event("NOTA", 2, row.note);

    if (row.reminder)
      reminders.push({
        companyId: DEMO_COMPANY_ID,
        contractId: id,
        text: row.reminder.text,
        date: toDate(addDays(today, row.reminder.inDays)),
        assigneeId: row.reminder.for && demoPeople[row.reminder.for].id,
        createdById: authorId,
      });

    for (const { supplier, amount, billing = row.billing, notes } of row.quotes ?? [])
      quotes.push({
        companyId: DEMO_COMPANY_ID,
        contractId: id,
        forEndsOn: toDate(endsOn),
        supplier,
        amountCents: cents(amount),
        billing,
        notes,
        createdById: authorId,
      });

    contracts.push({
      id,
      companyId: DEMO_COMPANY_ID,
      requestId: id,
      title: row.title,
      supplier: row.supplier,
      category: row.category,
      amountCents: cents(row.amount),
      proposedCents: row.proposedAmount ? cents(row.proposedAmount) : null,
      billing: row.billing,
      adjustBy: row.adjustBy,
      adjustPercent: row.adjustPercent,
      startsOn: toDate(startsOn),
      endsOn: toDate(endsOn),
      noticeDays: row.noticeDays,
      decideBy: toDate(decideBy(endsOn, row.noticeDays)),
      autoRenews: row.autoRenews,
      decision: row.ending ? "ENCERRAR" : row.renegotiating ? "RENEGOCIAR" : "NENHUMA",
      ownerId: row.owner && demoPeople[row.owner].id,
      search: searchable(`${row.title} ${row.supplier}`),
      createdById: authorId,
    });
  }
  return { contracts, periods, events, reminders, quotes };
}

const needsRestore = (company: { createdAt: Date } | null, now: Date) =>
  !company || calendarDaysBetween(company.createdAt, now) > 0;

/** Monta a demonstração na primeira entrada de cada dia. A data da empresa diz quando foi a última vez. */
async function restoreIfNeeded(now: Date) {
  const where = { id: DEMO_COMPANY_ID };
  if (!needsRestore(await prisma.company.findUnique({ where }), now)) return;

  const { password } = await auth.$context;
  const hash = await password.hash(await demoPassword());
  await prisma.$transaction(
    async (tx) => {
      // Só uma entrada restaura. As outras esperam aqui e encontram tudo pronto.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(7310)`;
      if (!needsRestore(await tx.company.findUnique({ where }), now)) return;

      await tx.company.deleteMany({ where });
      await tx.session.deleteMany({
        where: { userId: { in: demoUserIds }, createdAt: { lt: new Date(now.getTime() - DAY_MS) } },
      });
      // A limpeza do dia, para nada antigo se acumular.
      await tx.session.deleteMany({ where: { expiresAt: { lt: now } } });
      await tx.rateLimit.deleteMany({ where: oldLimits(now) });
      for (const { id, name, email } of Object.values(demoPeople)) {
        await tx.user.upsert({
          where: { id },
          create: { id, name, email, emailVerified: true, updatedAt: now },
          update: { name, email },
        });
        await tx.account.upsert({
          where: { id },
          create: { id, accountId: id, providerId: "credential", userId: id, password: hash, updatedAt: now },
          update: { password: hash },
        });
      }
      await tx.company.create({
        data: {
          id: DEMO_COMPANY_ID,
          name: "Café Demonstração",
          phone: "(11) 90000-0000",
          plan: "EMPRESA",
          createdAt: now,
          members: {
            create: (Object.keys(demoPeople) as Role[]).map((role) => ({ role, userId: demoPeople[role].id })),
          },
        },
      });
      const { contracts, periods, events, reminders, quotes } = buildContracts(now);
      await tx.contract.createMany({ data: contracts });
      await tx.contractPeriod.createMany({ data: periods });
      await tx.contractEvent.createMany({ data: events });
      await tx.reminder.createMany({ data: reminders });
      await tx.quote.createMany({ data: quotes });
    },
    { maxWait: 10_000, timeout: 20_000 },
  );
}

/** Abre uma sessão na demonstração. Devolve os cookies para a resposta. */
export async function enterDemo(role: Role, now = new Date(), visitor = "desconhecido"): Promise<string[]> {
  // A entrada não passa pelo limite de tentativas do login, então tem o seu. Por visitante,
  // para uma pessoa só não fechar a demonstração para as outras.
  await limitPerMinute(`demo:${visitor}`, MAX_ENTRIES_PER_VISITOR);
  const recent = await prisma.session.count({
    where: { userId: { in: demoUserIds }, createdAt: { gt: new Date(Date.now() - 60_000) } },
  });
  if (recent >= MAX_ENTRIES_PER_MINUTE)
    throw new AppError("INVALID", "Muita gente entrou agora. Tente de novo em um minuto.");
  await restoreIfNeeded(now);
  const response = await auth.api.signInEmail({
    body: { email: demoPeople[role].email, password: await demoPassword() },
    asResponse: true,
  });
  if (!response.ok) throw new Error(`A demonstração não abriu a sessão (${response.status}).`);
  return response.headers.getSetCookie();
}
