import { beforeEach, expect, test } from "vitest";
import type { Actor } from "../../src/domain/permissions";
import { decideContract } from "../../src/server/contracts";
import { exportContracts, getOverview, getReport } from "../../src/server/reports";
import { addContract, createCompanyWith, joinCompany, resetDb } from "./helpers";

beforeEach(resetDb);
const now = new Date("2027-06-10T15:00:00Z");

async function setup() {
  const { actor: admin } = await createCompanyWith("ADMIN");
  const rent = await addContract(admin, { amount: "3.000,00" }); // 2027 inteiro
  await addContract(admin, { title: "Seguro", supplier: "Porto Firme", category: "SEGUROS", amount: "1.200,00", billing: "ANUAL", noticeDays: 0 });
  await addContract(admin, { title: "Sem valor", supplier: "Porto Firme", category: "OUTROS", amount: "", startsOn: "2027-01-01", endsOn: "2027-07-10", noticeDays: 10 });
  await decideContract(admin, rent.id, { action: "RENOVAR", version: 1, endsOn: "2028-12-31", amount: "3.300,00" }, now);
  const reader: Actor = { ...admin, userId: (await joinCompany(admin, "LEITOR")).id, role: "LEITOR" };
  return { admin, reader };
}

test("relatório do ano soma por mês, categoria e fornecedor, e tudo bate", async () => {
  const { admin } = await setup();
  const report = await getReport(admin, 2027, now);
  expect(report.months).toHaveLength(12);
  expect(report.months?.[0]).toEqual({ month: "2027-01", cents: 310000 });
  expect(report.totalCents).toBe(12 * 310000);
  expect(report.categories).toEqual([
    { category: "IMOVEL", count: 1, cents: 3600000 },
    { category: "SEGUROS", count: 1, cents: 120000 },
    { category: "OUTROS", count: 1, cents: 0 },
  ]);
  expect(report.suppliers?.map((row) => [row.name, row.cents])).toEqual([
    ["Imobiliária São Bento", 3600000],
    ["Porto Firme", 120000],
  ]);
  const next = await getReport(admin, 2028, now);
  expect(next.totalCents).toBe(12 * 330000);
  expect(next.previousCents).toBe(report.totalCents);
  expect(next.adjustments).toMatchObject([
    { title: "Aluguel da loja", previousCents: 300000, currentCents: 330000, percent: 10 },
  ]);
});

test("conta as decisões do ano em São Paulo", async () => {
  const { admin } = await setup();
  const year = new Date().getFullYear();
  expect((await getReport(admin, year)).decisions).toEqual({ RENOVADO: 1, RENEGOCIACAO: 0, ENCERRAMENTO: 0 });
  expect((await getReport(admin, year - 1)).decisions.RENOVADO).toBe(0);
});

test("ano fora das opções vira o atual", async () => {
  const { admin } = await setup();
  for (const year of [NaN, 1900, 2050]) expect((await getReport(admin, year, now)).year).toBe(2027);
});

test("resumo mostra situações, prazos por mês e custo já contratado", async () => {
  const { admin } = await setup();
  const overview = await getOverview(admin, now);
  expect(overview.situations.find((row) => row.situation === "DECIDIR")?.count).toBe(1);
  expect(overview.situations.reduce((sum, row) => sum + row.count, 0)).toBe(3);
  expect(overview.deadlines).toHaveLength(12);
  expect(overview.deadlines[0]).toEqual({ month: "2027-06", count: 1 }); // Sem valor: 30/06
  expect(overview.deadlines.find((row) => row.month === "2027-12")?.count).toBe(1); // Seguro
  expect(overview.costs?.[0]).toEqual({ month: "2027-06", cents: 310000 });
  expect(overview.costs?.at(-1)).toEqual({ month: "2028-05", cents: 330000 });
});

test("leitor recebe contagens, mas nenhum valor", async () => {
  const { reader } = await setup();
  const report = await getReport(reader, 2028, now);
  const overview = await getOverview(reader, now);
  expect(report).toMatchObject({ months: null, totalCents: null, previousCents: null, suppliers: null, adjustments: null });
  expect(report.categories).toEqual([{ category: "IMOVEL", count: 1, cents: null }]);
  expect(overview.costs).toBeNull();
  const csv = await exportContracts(reader, now);
  expect(csv).toContain("Aluguel da loja");
  expect(csv).not.toMatch(/Valor;|Cobrança|3300/);
  expect(JSON.stringify([report, overview])).not.toMatch(/\b3[03]00/);
});

test("planilha traz os valores para quem pode ver, só da própria empresa", async () => {
  const { admin } = await setup();
  const { actor: outsider } = await createCompanyWith("ADMIN");
  expect(await exportContracts(admin, now)).toContain("3300,00;por mês");
  expect((await exportContracts(outsider, now)).trim().split("\r\n")).toHaveLength(1);
  expect((await getReport(outsider, 2027, now)).totalCents).toBe(0);
  expect((await getOverview(outsider, now)).situations.every((row) => row.count === 0)).toBe(true);
});
