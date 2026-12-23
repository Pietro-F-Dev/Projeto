import { beforeEach, expect, test } from "vitest";
import { situations } from "../../src/domain/contract";
import type { Actor } from "../../src/domain/permissions";
import { getDashboard, listContracts } from "../../src/server/contract-search";
import { decideContract, getContract } from "../../src/server/contracts";
import { addContract, createCompanyWith, joinCompany, resetDb } from "./helpers";

beforeEach(resetDb);
const now = new Date("2027-06-10T15:00:00Z");

async function setup() {
  const { actor: admin } = await createCompanyWith("ADMIN");
  const add = (title: string, endsOn: string, noticeDays: number, extra = {}) =>
    addContract(admin, { title, startsOn: "2026-01-01", endsOn, noticeDays, ...extra });
  await add("Em dia", "2028-01-31", 30);
  await add("Limite hoje", "2027-08-09", 60);
  await add("Limite em 30 dias", "2027-07-10", 0, { billing: "ANUAL", amount: "1.200,00", supplier: "Seguradora Ágil 100%" });
  await add("Perdido", "2027-06-10", 1);
  await add("Vencido", "2027-06-09", 0);
  const ending = await add("A encerrar", "2027-06-10", 30);
  const ended = await add("Encerrado", "2027-06-09", 30);
  for (const { id } of [ending, ended])
    await decideContract(admin, id, { action: "ENCERRAR", version: 1, reason: "x" }, new Date("2027-05-01T12:00:00Z"));
  return admin;
}
const titles = (rows: { title: string }[]) => rows.map((row) => row.title);

test("o filtro do banco concorda com a regra em cada situação", async () => {
  const admin = await setup();
  let total = 0;
  for (const situation of situations) {
    const { contracts } = await listContracts(admin, { situation }, now);
    total += contracts.length;
    for (const contract of contracts)
      expect((await getContract(admin, contract.id, now)).situation, contract.title).toBe(situation);
  }
  expect(total).toBe(7);
  expect(titles((await listContracts(admin, { situation: "DECIDIR" }, now)).contracts)).toEqual([
    "Limite hoje",
    "Limite em 30 dias",
  ]);
});

test("painel põe na frente o que vence primeiro e soma o valor vigente", async () => {
  const admin = await setup();
  const dashboard = await getDashboard(admin, now);
  expect(titles(dashboard.urgent)).toEqual(["Vencido", "Perdido", "Limite hoje", "Limite em 30 dias"]);
  expect(dashboard.urgentTotal).toBe(4);
  // 4 vigentes de R$ 3.200 e um de R$ 1.200 por ano. Vencidos e encerrados não contam.
  expect(dashboard.monthlyCents).toBe(4 * 320000 + 10000);
  expect(dashboard.active).toBe(5);
  expect(titles(dashboard.timeline)).not.toContain("Encerrado");
  expect(titles(dashboard.timeline)).toContain("Em dia");
});

test("leitor não recebe valores no painel nem na lista", async () => {
  const admin = await setup();
  const reader: Actor = { ...admin, userId: (await joinCompany(admin, "LEITOR")).id, role: "LEITOR" };
  const dashboard = await getDashboard(reader, now);
  expect(dashboard.monthlyCents).toBeNull();
  expect(JSON.stringify([dashboard, await listContracts(reader, {}, now)])).not.toMatch(/amount|320000/i);
});

test("encerrados saem da lista comum, mas a busca os encontra", async () => {
  const admin = await setup();
  expect(titles((await listContracts(admin, {}, now)).contracts)).not.toContain("Encerrado");
  expect(titles((await listContracts(admin, { query: "encerrado" }, now)).contracts)).toEqual(["Encerrado"]);
});

test("busca por nome e fornecedor, com símbolos como texto", async () => {
  const admin = await setup();
  const find = async (query: string) => titles((await listContracts(admin, { query }, now)).contracts);
  expect(await find("agil")).toEqual(["Limite em 30 dias"]);
  expect(await find("100%")).toEqual(["Limite em 30 dias"]);
  expect(await find("PERDIDO")).toEqual(["Perdido"]);
  expect(await find("%")).toEqual(["Limite em 30 dias"]);
  expect(await find("nada disso")).toEqual([]);
});

test("filtra por categoria e pelos meus, e não mostra outra empresa", async () => {
  const admin = await setup();
  await addContract(admin, { title: "Meu", category: "SEGUROS", ownerId: admin.userId });
  expect(titles((await listContracts(admin, { mine: true }, now)).contracts)).toEqual(["Meu"]);
  expect(titles((await listContracts(admin, { category: "SEGUROS" }, now)).contracts)).toEqual(["Meu"]);
  const { actor: outsider } = await createCompanyWith("ADMIN");
  expect((await listContracts(outsider, {}, now)).total).toBe(0);
  expect((await getDashboard(outsider, now)).timeline).toEqual([]);
});

test("pagina de 30 em 30 e corrige página impossível", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  await Promise.all(Array.from({ length: 31 }, () => addContract(actor)));
  expect((await listContracts(actor, {}, now)).contracts).toHaveLength(30);
  expect((await listContracts(actor, { page: 2 }, now)).contracts).toHaveLength(1);
  expect((await listContracts(actor, { page: 99 }, now)).page).toBe(2);
  for (const page of [0, NaN, 1.5]) expect((await listContracts(actor, { page }, now)).page).toBe(1);
});

test("renovado com antecedência continua contando pelo período que ainda corre", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { id } = await addContract(actor); // R$ 3.200 por mês, até 31/12/2027
  await decideContract(actor, id, { action: "RENOVAR", version: 1, endsOn: "2028-12-31", amount: "5.000" }, now);
  const dashboard = await getDashboard(actor, now);
  expect(dashboard).toMatchObject({ active: 1, monthlyCents: 320000 });
  expect(dashboard.timeline).toMatchObject([{ startsOn: "2027-01-01", endsOn: "2028-12-31" }]);
  expect(await getDashboard(actor, new Date("2028-01-01T15:00:00Z"))).toMatchObject({ active: 1, monthlyCents: 500000 });
});
