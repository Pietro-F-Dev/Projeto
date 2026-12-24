import { beforeEach, expect, test, vi } from "vitest";
import { getExpectedRenewal, latestIndex } from "../../src/server/adjustment";
import { decideContract, getContract, updateContract } from "../../src/server/contracts";
import { prisma } from "../../src/server/db";
import { addQuote, deleteQuote, listQuotes } from "../../src/server/quotes";
import type { Actor } from "../../src/domain/permissions";
import { addContract, contractInput, createCompanyWith, joinCompany, resetDb } from "./helpers";

beforeEach(resetDb);
const now = new Date("2027-06-10T15:00:00Z");
const later = (hours: number) => new Date(now.getTime() + hours * 3_600_000);
const ibge = (percent: string, month = "202705") =>
  vi.fn(async () => Response.json([{ resultados: [{ series: [{ serie: { [month]: percent } }] }] }]));
const quote = { supplier: "Outra imobiliária", amount: "2.900,00", billing: "MENSAL" as const, notes: "" };

test("índice é buscado uma vez por dia e sobrevive à queda da fonte", async () => {
  const first = ibge("4.82");
  expect(await latestIndex("IPCA", now, first)).toEqual({ month: "2027-05", percent: 482 });
  await latestIndex("IPCA", later(2), first);
  expect(first).toHaveBeenCalledTimes(1);
  const down = vi.fn(async () => { throw new TypeError("sem rede"); });
  expect(await latestIndex("IPCA", later(30), down)).toEqual({ month: "2027-05", percent: 482 });
  // Depois de falhar, não insiste a cada página aberta.
  await latestIndex("IPCA", later(30.1), down);
  expect(down).toHaveBeenCalledTimes(1);
  expect(await latestIndex("IPCA", later(60), ibge("5.00", "202706"))).toEqual({ month: "2027-06", percent: 500 });
});

test("sem nenhum valor guardado, a queda não derruba a página", async () => {
  expect(await latestIndex("INPC", now, async () => new Response("erro", { status: 500 }))).toBeNull();
});

test("contrato guarda a regra e calcula o valor previsto", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const fixed = await addContract(actor, { adjustBy: "FIXO", adjustPercent: "5" });
  expect(await getExpectedRenewal(actor, await getContract(actor, fixed.id, now), now)).toEqual({ percent: 500, month: null, amountCents: 336_000 });
  const byIndex = await addContract(actor, { adjustBy: "IPCA", adjustPercent: "7" });
  const contract = await getContract(actor, byIndex.id, now);
  expect(contract).toMatchObject({ adjustBy: "IPCA", adjustPercent: null });
  expect(await getExpectedRenewal(actor, contract, now, ibge("4.82"))).toEqual({ percent: 482, month: "2027-05", amountCents: 335_424 });
  const none = await addContract(actor);
  expect(await getExpectedRenewal(actor, await getContract(actor, none.id, now), now)).toBeNull();
  await expect(addContract(actor, { adjustBy: "FIXO", adjustPercent: "" })).rejects.toMatchObject({ code: "INVALID" });
  await expect(addContract(actor, { adjustBy: "SELIC" as never })).rejects.toMatchObject({ code: "INVALID" });
});

test("propostas ficam fora do alcance do leitor e de outra empresa", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { id } = await addContract(actor, { adjustBy: "FIXO", adjustPercent: "5" });
  const { id: quoteId } = await addQuote(actor, id, quote);
  expect(await listQuotes(actor, id)).toMatchObject([{ id: quoteId, supplier: "Outra imobiliária", amountCents: 290_000, billing: "MENSAL" }]);
  const reader: Actor = { ...actor, userId: (await joinCompany(actor, "LEITOR")).id, role: "LEITOR" };
  await expect(listQuotes(reader, id)).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(addQuote(reader, id, quote)).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(deleteQuote(reader, quoteId)).rejects.toMatchObject({ code: "FORBIDDEN" });
  expect(await getExpectedRenewal(reader, await getContract(reader, id, now), now)).toBeNull();
  const { actor: stranger } = await createCompanyWith("ADMIN");
  expect(await listQuotes(stranger, id)).toEqual([]);
  await expect(addQuote(stranger, id, quote)).rejects.toMatchObject({ code: "NOT_FOUND" });
  await expect(deleteQuote(stranger, quoteId)).rejects.toMatchObject({ code: "NOT_FOUND" });
  await deleteQuote(actor, quoteId);
  expect(await listQuotes(actor, id)).toEqual([]);
});

test("proposta exige valor, e cada contrato aceita até 10", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { id } = await addContract(actor);
  for (const wrong of [{ amount: "" }, { amount: "0" }, { amount: "x" }, { supplier: " " }, { billing: "DIARIO" as never }])
    await expect(addQuote(actor, id, { ...quote, ...wrong }), JSON.stringify(wrong)).rejects.toMatchObject({ code: "INVALID" });
  for (let i = 0; i < 10; i++) await addQuote(actor, id, quote);
  await expect(addQuote(actor, id, quote)).rejects.toMatchObject({ code: "INVALID" });
});

test("propostas valem para o período: somem ao renovar, voltam ao desfazer e seguem uma correção de data", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { id } = await addContract(actor);
  await addQuote(actor, id, quote);
  await updateContract(actor, id, 1, contractInput({ endsOn: "2027-11-30" }), now);
  expect(await listQuotes(actor, id)).toHaveLength(1);
  await decideContract(actor, id, { action: "RENOVAR", version: 2, endsOn: "2028-11-30", amount: "3.300,00" }, now);
  expect(await listQuotes(actor, id)).toHaveLength(0);
  await decideContract(actor, id, { action: "DESFAZER_RENOVACAO", version: 3 }, now);
  expect(await listQuotes(actor, id)).toHaveLength(1);
  expect(await prisma.quote.count()).toBe(1);
});
