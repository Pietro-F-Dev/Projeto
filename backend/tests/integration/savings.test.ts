import { beforeEach, expect, test } from "vitest";
import { decideContract, getContract, updateContract } from "../../src/server/contracts";
import { getOverview, getReport } from "../../src/server/reports";
import { addContract, contractInput, createCompanyWith, joinCompany, resetDb } from "./helpers";

beforeEach(resetDb);
const now = new Date("2027-06-10T15:00:00Z");
const renew = { action: "RENOVAR" as const, version: 1, endsOn: "2028-12-31", amount: "3.300,00", proposed: "3.500,00" };

test("a renovação guarda o valor pedido, e o relatório soma a economia no ano certo", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const rent = await addContract(actor);
  const phone = await addContract(actor, { title: "Telefone", amount: "100,00", endsOn: "2027-06-30", noticeDays: 0 });
  await decideContract(actor, rent.id, renew, now);
  await decideContract(actor, phone.id, { action: "ENCERRAR", version: 1, reason: "Sem uso" }, now);

  expect((await getContract(actor, rent.id, now)).money).toMatchObject({ proposedCents: 350000 });
  expect((await getReport(actor, 2027, now)).savings).toEqual({
    totalCents: 60000,
    items: [{ id: phone.id, title: "Telefone", kind: "ENCERRAMENTO", cents: 60000 }],
  });
  expect((await getReport(actor, 2028, now)).savings?.items).toMatchObject([
    { title: "Aluguel da loja", kind: "NEGOCIACAO", cents: 240000 },
    { title: "Telefone", cents: 60000 },
  ]);
  expect((await getOverview(actor, now)).savedThisYearCents).toBe(60000);
  const reader = { ...actor, userId: (await joinCompany(actor, "LEITOR")).id, role: "LEITOR" as const };
  expect((await getReport(reader, 2028, now)).savings).toBeNull();
  expect((await getOverview(reader, now)).savedThisYearCents).toBeNull();
  expect(JSON.stringify(await getContract(reader, rent.id, now))).not.toContain("proposed");
});

test("desfazer a renovação ou mudar a cobrança não deixa economia falsa", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { id } = await addContract(actor);
  await decideContract(actor, id, renew, now);
  await updateContract(actor, id, 2, contractInput({ startsOn: "2028-01-01", endsOn: "2028-12-31", amount: "39.600,00", billing: "ANUAL" }), now);
  expect((await getReport(actor, 2028, now)).savings?.totalCents).toBe(0);
  await decideContract(actor, id, { action: "DESFAZER_RENOVACAO", version: 3 }, now);
  expect((await getContract(actor, id, now)).money).toMatchObject({ amountCents: 320000, proposedCents: null });
});

test("valor pedido exige o valor combinado", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { id } = await addContract(actor);
  await expect(decideContract(actor, id, { ...renew, amount: "" }, now)).rejects.toMatchObject({ code: "INVALID" });
});
