import "server-only";
import { getSituation, monthlyCents, SOON_DAYS, type Category, type Situation } from "../domain/contract";
import { addDays, daysBetween, todayInSaoPaulo, type PlainDate } from "../domain/dates";
import { can, type Actor } from "../domain/permissions";
import { searchable } from "../domain/text";
import type { Prisma } from "../generated/prisma/client";
import { toDate, toPlain } from "./contracts";
import { prisma } from "./db";
import { escapeLike } from "./validation";

const PAGE_SIZE = 30;
const URGENT_LIMIT = 6;
const TIMELINE_LIMIT = 10;

const order = [{ decideBy: "asc" }, { endsOn: "asc" }, { id: "asc" }] satisfies Prisma.ContractOrderByWithRelationInput[];

export const rowFields = {
  id: true,
  title: true,
  supplier: true,
  category: true,
  startsOn: true,
  endsOn: true,
  decideBy: true,
  autoRenews: true,
  decision: true,
  owner: { select: { name: true } },
  // Renovado com antecedência: o período anterior ainda pode estar correndo.
  periods: { select: { startsOn: true, endsOn: true }, orderBy: { startsOn: "asc" } },
} satisfies Prisma.ContractSelect;

export function toRow(contract: Prisma.ContractGetPayload<{ select: typeof rowFields }>, today: PlainDate) {
  const { owner, periods, ...rest } = contract;
  const running = periods.find((period) => toPlain(period.endsOn) >= today);
  const endsOn = toPlain(contract.endsOn);
  const deadline = toPlain(contract.decideBy);
  return {
    ...rest,
    startsOn: toPlain((running ?? contract).startsOn),
    endsOn,
    decideBy: deadline,
    ownerName: owner?.name ?? null,
    situation: getSituation({ decision: contract.decision, endsOn, decideBy: deadline }, today),
    /** Negativo quando já passou. */
    daysToDecide: daysBetween(today, deadline),
    daysToEnd: daysBetween(today, endsOn),
  };
}

export type ContractRow = ReturnType<typeof toRow>;

/** A mesma regra de getSituation, escrita como filtro. Um teste confere se as duas concordam. */
function whereSituation(situation: Situation, today: PlainDate): Prisma.ContractWhereInput {
  const now = toDate(today);
  const soon = toDate(addDays(today, SOON_DAYS));
  const open = { not: "ENCERRAR" } as const;
  switch (situation) {
    case "ENCERRADO":
      return { decision: "ENCERRAR", endsOn: { lt: now } };
    case "ENCERRANDO":
      return { decision: "ENCERRAR", endsOn: { gte: now } };
    case "VENCIDO":
      return { decision: open, endsOn: { lt: now } };
    case "PRAZO_PERDIDO":
      return { decision: open, endsOn: { gte: now }, decideBy: { lt: now } };
    case "DECIDIR":
      return { decision: open, decideBy: { gte: now, lte: soon } };
    case "EM_DIA":
      return { decision: open, decideBy: { gt: soon } };
  }
}

export async function listContracts(
  actor: Actor,
  input: { query?: string; situation?: Situation; category?: Category; mine?: boolean; page?: number },
  now = new Date(),
) {
  const today = todayInSaoPaulo(now);
  const text = searchable((input.query ?? "").slice(0, 100));
  const filtered = Boolean(text || input.situation || input.category || input.mine);
  const where: Prisma.ContractWhereInput = {
    // Sem filtro, os encerrados não tomam o lugar do que ainda corre.
    ...(!filtered && { NOT: whereSituation("ENCERRADO", today) }),
    ...(input.situation && whereSituation(input.situation, today)),
    companyId: actor.companyId,
    category: input.category,
    ownerId: input.mine ? actor.userId : undefined,
    search: text ? { contains: escapeLike(text) } : undefined,
  };
  const total = await prisma.contract.count({ where });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const wanted = input.page ?? 1;
  const page = Number.isInteger(wanted) && wanted >= 1 ? Math.min(wanted, pages) : 1;
  const contracts = await prisma.contract.findMany({
    where,
    select: rowFields,
    orderBy: order,
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });
  return { contracts: contracts.map((contract) => toRow(contract, today)), total, page, pages };
}

export async function getDashboard(actor: Actor, now = new Date()) {
  const today = todayInSaoPaulo(now);
  const { companyId } = actor;
  const urgentWhere: Prisma.ContractWhereInput = {
    companyId,
    decision: { not: "ENCERRAR" },
    decideBy: { lte: toDate(addDays(today, SOON_DAYS)) },
  };
  const running = { startsOn: { lte: toDate(today) }, endsOn: { gte: toDate(today) } };
  const seesMoney = can(actor.role, "contract.viewAmount");
  const timelineWhere: Prisma.ContractWhereInput = { companyId, endsOn: { gte: toDate(today) } };
  const [registered, urgentTotal, urgent, timelineTotal, timeline, active, current, earlier] = await Promise.all([
    prisma.contract.count({ where: { companyId } }),
    prisma.contract.count({ where: urgentWhere }),
    prisma.contract.findMany({ where: urgentWhere, select: rowFields, orderBy: order, take: URGENT_LIMIT }),
    prisma.contract.count({ where: timelineWhere }),
    prisma.contract.findMany({
      where: timelineWhere,
      select: rowFields,
      orderBy: order,
      take: TIMELINE_LIMIT,
    }),
    prisma.contract.count({ where: { companyId, OR: [running, { periods: { some: running } }] } }),
    seesMoney
      ? prisma.contract.groupBy({ by: ["billing"], where: { companyId, ...running }, _sum: { amountCents: true } })
      : [],
    seesMoney
      ? prisma.contractPeriod.groupBy({
          by: ["billing"],
          where: { contract: { companyId }, ...running },
          _sum: { amountCents: true },
        })
      : [],
  ]);
  return {
    today,
    registered,
    active,
    urgentTotal,
    urgent: urgent.map((contract) => toRow(contract, today)),
    timelineTotal,
    timeline: timeline.map((contract) => toRow(contract, today)),
    /** Quanto os contratos vigentes custam por mês. Os anuais entram divididos por 12. */
    monthlyCents: seesMoney
      ? [...current, ...earlier].reduce(
          (total, { billing, _sum }) => total + monthlyCents(_sum.amountCents ?? 0, billing),
          0,
        )
      : null,
  };
}
