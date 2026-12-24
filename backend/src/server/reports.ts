import "server-only";
import { getSituation, situations, type Billing, type Category } from "../domain/contract";
import { costInMonth, monthOf, monthsFrom, type CostPeriod, type Month } from "../domain/costs";
import { toCsv } from "../domain/csv";
import { formatPlainDate, todayInSaoPaulo } from "../domain/dates";
import { billingLabels, categoryLabels, situationLabels } from "../domain/labels";
import { moneyInput } from "../domain/money";
import { can, type Actor } from "../domain/permissions";
import { savingsOf, type PricedPeriod } from "../domain/savings";
import { toPlain } from "./contracts";
import { prisma } from "./db";

const TOP_SUPPLIERS = 8;

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

/** Contratos com todos os períodos, do mais antigo ao atual. Para o leitor, os valores nem saem do banco. */
async function loadContracts(actor: Actor, now: Date) {
  const today = todayInSaoPaulo(now);
  const seesMoney = can(actor.role, "contract.viewAmount");
  const period = { startsOn: true, endsOn: true, billing: true, amountCents: seesMoney, proposedCents: seesMoney } as const;
  const contracts = await prisma.contract.findMany({
    where: { companyId: actor.companyId },
    select: {
      ...period,
      id: true,
      title: true,
      supplier: true,
      category: true,
      noticeDays: true,
      decideBy: true,
      autoRenews: true,
      decision: true,
      owner: { select: { name: true } },
      periods: { select: period, orderBy: { startsOn: "asc" } },
    },
    orderBy: [{ decideBy: "asc" }, { id: "asc" }],
  });
  const toCost = (row: {
    startsOn: Date;
    endsOn: Date;
    billing: Billing;
    amountCents?: number | null;
    proposedCents?: number | null;
  }): PricedPeriod => ({
    startsOn: toPlain(row.startsOn),
    endsOn: toPlain(row.endsOn),
    billing: row.billing,
    amountCents: row.amountCents ?? null,
    proposedCents: row.proposedCents ?? null,
  });
  return {
    today,
    seesMoney,
    contracts: contracts.map((contract) => {
      const current = toCost(contract);
      const decideBy = toPlain(contract.decideBy);
      return {
        ...contract,
        ...current,
        decideBy,
        situation: getSituation({ decision: contract.decision, endsOn: current.endsOn, decideBy }, today),
        periods: [...contract.periods.map(toCost), current],
      };
    }),
  };
}

const costsByMonth = (contracts: { periods: CostPeriod[] }[], months: Month[]) =>
  months.map((month) => ({ month, cents: sum(contracts.map(({ periods }) => costInMonth(periods, month))) }));

type LoadedContract = Awaited<ReturnType<typeof loadContracts>>["contracts"][number];

/** Economia que cai nos meses pedidos, por contrato e motivo, da maior para a menor. */
function savingsIn(contracts: LoadedContract[], months: Month[]) {
  const items = contracts
    .flatMap((contract) => {
      const savings = savingsOf(contract);
      return (["NEGOCIACAO", "ENCERRAMENTO"] as const).map((kind) => {
        const periods = savings.filter((saving) => saving.kind === kind);
        return { id: contract.id, title: contract.title, kind, cents: sum(months.map((month) => costInMonth(periods, month))) };
      });
    })
    .filter((item) => item.cents > 0)
    .sort((a, b) => b.cents - a.cents);
  return { totalCents: sum(items.map((item) => item.cents)), items };
}

/** Resumo do painel: como estão os contratos hoje e o que vem nos próximos 12 meses. */
export async function getOverview(actor: Actor, now = new Date()) {
  const { today, seesMoney, contracts } = await loadContracts(actor, now);
  const months = monthsFrom(monthOf(today), 12);
  const pending = contracts.filter((contract) => contract.decision !== "ENCERRAR" && contract.decideBy >= today);
  return {
    situations: situations.map((situation) => ({
      situation,
      count: contracts.filter((contract) => contract.situation === situation).length,
    })),
    /** Datas limite que ainda não passaram, no mês em que caem. */
    deadlines: months.map((month) => ({
      month,
      count: pending.filter((contract) => monthOf(contract.decideBy) === month).length,
    })),
    costs: seesMoney ? costsByMonth(contracts, months) : null,
    savedThisYearCents: seesMoney ? savingsIn(contracts, monthsFrom(`${today.slice(0, 4)}-01`, 12)).totalCents : null,
  };
}

export async function getReport(actor: Actor, wantedYear: number, now = new Date()) {
  const { today, seesMoney, contracts } = await loadContracts(actor, now);
  const currentYear = Number(today.slice(0, 4));
  const years = [currentYear - 1, currentYear, currentYear + 1];
  const year = years.includes(wantedYear) ? wantedYear : currentYear;
  const months = monthsFrom(`${year}-01`, 12);

  const inYear = contracts
    .filter(({ periods }) => periods.some(({ startsOn, endsOn }) => startsOn <= `${year}-12-31` && endsOn >= `${year}-01-01`))
    .map((contract) => ({
      ...contract,
      cents: sum(months.map((month) => costInMonth(contract.periods, month))),
    }));

  const byCategory = new Map<Category, { count: number; cents: number }>();
  const bySupplier = new Map<string, number>();
  for (const { category, supplier, cents } of inYear) {
    const row = byCategory.get(category) ?? { count: 0, cents: 0 };
    byCategory.set(category, { count: row.count + 1, cents: row.cents + cents });
    bySupplier.set(supplier, (bySupplier.get(supplier) ?? 0) + cents);
  }

  const adjustments = inYear.flatMap(({ id, title, periods }) =>
    periods.slice(1).flatMap((period, i) => {
      const previous = periods[i];
      // Mudou a forma de cobrança ou não há valor: a comparação enganaria.
      if (!period.startsOn.startsWith(`${year}`) || previous.billing !== period.billing) return [];
      if (!previous.amountCents || !period.amountCents) return [];
      return {
        id,
        title,
        startsOn: period.startsOn,
        billing: period.billing,
        previousCents: previous.amountCents,
        currentCents: period.amountCents,
        percent: Math.round((period.amountCents / previous.amountCents - 1) * 1000) / 10,
      };
    }),
  );

  // São Paulo está sempre três horas atrás de UTC.
  const events = await prisma.contractEvent.groupBy({
    by: ["type"],
    where: {
      companyId: actor.companyId,
      type: { in: ["RENOVADO", "RENEGOCIACAO", "ENCERRAMENTO"] },
      createdAt: { gte: new Date(`${year}-01-01T03:00:00Z`), lt: new Date(`${year + 1}-01-01T03:00:00Z`) },
    },
    _count: true,
  });
  const decided = (type: string) => events.find((event) => event.type === type)?._count ?? 0;
  const monthlyCosts = costsByMonth(contracts, months);

  return {
    year,
    years,
    contractCount: inYear.length,
    decisions: {
      RENOVADO: decided("RENOVADO"),
      RENEGOCIACAO: decided("RENEGOCIACAO"),
      ENCERRAMENTO: decided("ENCERRAMENTO"),
    },
    categories: [...byCategory]
      .map(([category, row]) => ({ category, count: row.count, cents: seesMoney ? row.cents : null }))
      .sort((a, b) => (b.cents ?? 0) - (a.cents ?? 0) || b.count - a.count),
    months: seesMoney ? monthlyCosts : null,
    totalCents: seesMoney ? sum(monthlyCosts.map((row) => row.cents)) : null,
    previousCents: seesMoney
      ? sum(costsByMonth(contracts, monthsFrom(`${year - 1}-01`, 12)).map((row) => row.cents))
      : null,
    suppliers: seesMoney
      ? [...bySupplier]
          .map(([name, cents]) => ({ name, cents }))
          .filter((row) => row.cents > 0)
          .sort((a, b) => b.cents - a.cents)
          .slice(0, TOP_SUPPLIERS)
      : null,
    savings: seesMoney ? savingsIn(contracts, months) : null,
    adjustments: seesMoney ? adjustments.sort((a, b) => b.percent - a.percent) : null,
  };
}

/** Todos os contratos em CSV. Quem não vê valores recebe a planilha sem essas colunas. */
export async function exportContracts(actor: Actor, now = new Date()): Promise<string> {
  const { seesMoney, contracts } = await loadContracts(actor, now);
  return toCsv([
    [
      "Nome", "Fornecedor", "Categoria", "Situação", "Início", "Fim", "Data limite", "Dias de aviso",
      "Renova sozinho", "Responsável", ...(seesMoney ? ["Valor", "Cobrança"] : []),
    ],
    ...contracts.map((contract) => [
      contract.title,
      contract.supplier,
      categoryLabels[contract.category],
      situationLabels[contract.situation],
      formatPlainDate(contract.startsOn),
      formatPlainDate(contract.endsOn),
      formatPlainDate(contract.decideBy),
      String(contract.noticeDays),
      contract.autoRenews ? "Sim" : "Não",
      contract.owner?.name ?? "",
      ...(seesMoney
        ? [contract.amountCents == null ? "" : moneyInput(contract.amountCents), billingLabels[contract.billing]]
        : []),
    ]),
  ]);
}
