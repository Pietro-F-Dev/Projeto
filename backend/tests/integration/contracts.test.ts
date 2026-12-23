import { randomUUID } from "node:crypto";
import { beforeEach, expect, test } from "vitest";
import { DEMO_COMPANY_ID, demoPeople } from "../../src/domain/demo";
import type { Actor } from "../../src/domain/permissions";
import {
  addNote,
  createContract,
  decideContract,
  getContract,
  updateContract,
} from "../../src/server/contracts";
import { listContracts } from "../../src/server/contract-search";
import { prisma } from "../../src/server/db";
import { enterDemo } from "../../src/server/demo";
import { listAssignees, removeMember } from "../../src/server/team";
import { addContract, contractInput, createCompanyWith, joinCompany, resetDb } from "./helpers";

beforeEach(resetDb);

const now = new Date("2027-06-10T15:00:00Z");

async function setup() {
  const { actor: admin } = await createCompanyWith("ADMIN");
  const user = await joinCompany(admin, "GESTOR");
  const manager: Actor = { userId: user.id, companyId: admin.companyId, role: "GESTOR" };
  const { id } = await addContract(admin);
  return { admin, manager, id };
}

test("guarda o contrato e calcula a data limite", async () => {
  const { admin, id } = await setup();
  expect(await getContract(admin, id, now)).toMatchObject({
    title: "Aluguel da loja",
    supplier: "Imobiliária São Bento",
    startsOn: "2027-01-01",
    endsOn: "2027-12-31",
    noticeDays: 60,
    decideBy: "2027-11-01",
    situation: "EM_DIA",
    autoRenews: true,
    money: { amountCents: 320000, documentUrl: null },
    version: 1,
    events: [{ type: "CRIADO", authorName: "Pessoa" }],
    actions: ["RENOVAR", "RENEGOCIAR", "ENCERRAR"],
  });
});

test("clique duplo cria um contrato só", async () => {
  const { actor } = await createCompanyWith("GESTOR");
  const requestId = randomUUID();
  const [a, b] = await Promise.all([
    createContract(actor, requestId, contractInput()),
    createContract(actor, requestId, contractInput()),
  ]);
  expect(a).toEqual(b);
  expect(await prisma.contract.count()).toBe(1);
});

test("recusa dados inválidos", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { user: stranger } = await createCompanyWith("ADMIN");
  for (const invalid of [
    { title: "  " },
    { supplier: "" },
    { category: "INVENTADA" as never },
    { billing: "SEMANAL" as never },
    { amount: "muito" },
    { startsOn: "2027-02-30" },
    { startsOn: "2028-01-01" },
    { noticeDays: -1 },
    { noticeDays: 1.5 },
    { noticeDays: NaN },
    { noticeDays: 366 },
    { documentUrl: "javascript:alert(1)" },
    { documentUrl: "contrato.pdf" },
    { ownerId: stranger.id },
  ])
    await expect(addContract(actor, invalid), JSON.stringify(invalid)).rejects.toMatchObject({ code: "INVALID" });
  expect(await prisma.contract.count()).toBe(0);
  await addContract(actor, { amount: "", documentUrl: "https://exemplo.test/contrato.pdf" });
});

test("leitor consulta sem valores nem documento, e não altera nada", async () => {
  const { admin, id } = await setup();
  const { id: withLink } = await addContract(admin, { documentUrl: "https://exemplo.test/c.pdf" });
  await decideContract(admin, withLink, { action: "RENOVAR", version: 1, endsOn: "2028-12-31", amount: "9.999,00" }, now);
  const reader: Actor = { userId: (await joinCompany(admin, "LEITOR")).id, companyId: admin.companyId, role: "LEITOR" };
  const seen = await getContract(reader, withLink, now);
  expect(seen.money).toBeUndefined();
  expect(seen.actions).toEqual([]);
  expect(JSON.stringify(seen)).not.toMatch(/320000|999900|3\.200|9\.999|c\.pdf/);
  for (const attempt of [
    () => addContract(reader),
    () => updateContract(reader, id, 1, contractInput(), now),
    () => decideContract(reader, id, { action: "RENEGOCIAR", version: 1 }, now),
    () => addNote(reader, id, "oi"),
  ])
    await expect(attempt()).rejects.toMatchObject({ code: "FORBIDDEN" });
});

test("contrato de outra empresa não existe para quem é de fora", async () => {
  const { id } = await setup();
  const { actor: outsider } = await createCompanyWith("ADMIN");
  for (const attempt of [
    () => getContract(outsider, id, now),
    () => updateContract(outsider, id, 1, contractInput(), now),
    () => decideContract(outsider, id, { action: "RENEGOCIAR", version: 1 }, now),
    () => addNote(outsider, id, "oi"),
  ])
    await expect(attempt()).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect((await prisma.contract.findFirstOrThrow()).version).toBe(1);
});

test("editar recalcula a data limite e registra o que mudou, sem citar valores", async () => {
  const { admin, id } = await setup();
  await updateContract(admin, id, 1, contractInput({ noticeDays: 30, amount: "4.100,00" }), now);
  const contract = await getContract(admin, id, now);
  expect(contract).toMatchObject({ decideBy: "2027-12-01", version: 2, money: { amountCents: 410000 } });
  expect(contract.events[0]).toMatchObject({ type: "EDITADO", text: "Valor, dias de aviso" });
  // Salvar sem mudar nada não polui o histórico.
  await updateContract(admin, id, 2, contractInput({ noticeDays: 30, amount: "4100" }), now);
  expect(await getContract(admin, id, now)).toMatchObject({ version: 2 });
  expect(await prisma.contractEvent.count()).toBe(2);
});

test("duas pessoas ao mesmo tempo: a segunda é avisada", async () => {
  const { admin, manager, id } = await setup();
  const results = await Promise.allSettled([
    decideContract(admin, id, { action: "RENOVAR", version: 1, endsOn: "2028-12-31", amount: "3.200" }, now),
    decideContract(manager, id, { action: "ENCERRAR", version: 1, reason: "Mudança" }, now),
  ]);
  expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
  expect(results.find((result) => result.status === "rejected")).toMatchObject({ reason: { code: "CONFLICT" } });
  await expect(updateContract(admin, id, 1, contractInput(), now)).rejects.toMatchObject({ code: "CONFLICT" });
});

test("renovar abre outro período e guarda o anterior", async () => {
  const { admin, id } = await setup();
  await decideContract(admin, id, { action: "RENEGOCIAR", version: 1, reason: "Pedir desconto" }, now);
  await decideContract(
    admin, id,
    { action: "RENOVAR", version: 2, endsOn: "2028-12-31", amount: "3.000,00", reason: "Desconto aceito" },
    now,
  );
  const contract = await getContract(admin, id, now);
  expect(contract).toMatchObject({
    startsOn: "2028-01-01",
    endsOn: "2028-12-31",
    decideBy: "2028-11-01",
    decision: "NENHUMA",
    money: { amountCents: 300000 },
    periods: [{ startsOn: "2027-01-01", endsOn: "2027-12-31", amountCents: 320000 }],
  });
  expect(contract.events[0]).toMatchObject({ type: "RENOVADO", text: "Novo fim: 31/12/2028. Desconto aceito" });
  await expect(
    decideContract(admin, id, { action: "RENOVAR", version: 3, endsOn: "2028-12-31", amount: "" }, now),
  ).rejects.toMatchObject({ code: "INVALID" });
});

test("encerrar exige motivo e pode ser desfeito", async () => {
  const { admin, id } = await setup();
  await expect(decideContract(admin, id, { action: "ENCERRAR", version: 1, reason: " " }, now)).rejects.toMatchObject({ code: "INVALID" });
  await decideContract(admin, id, { action: "ENCERRAR", version: 1, reason: "Mudança de endereço" }, now);
  expect(await getContract(admin, id, now)).toMatchObject({ situation: "ENCERRANDO", actions: ["REABRIR"] });
  await decideContract(admin, id, { action: "REABRIR", version: 2 }, now);
  expect(await getContract(admin, id, now)).toMatchObject({ situation: "EM_DIA" });

  await decideContract(admin, id, { action: "ENCERRAR", version: 3, reason: "Agora sim" }, now);
  const later = new Date("2028-01-01T15:00:00Z");
  expect(await getContract(admin, id, later)).toMatchObject({ situation: "ENCERRADO", actions: ["REABRIR"] });
  await expect(updateContract(admin, id, 4, contractInput(), later)).rejects.toMatchObject({ code: "INVALID" });
  await addNote(admin, id, "Chaves devolvidas");
  expect((await getContract(admin, id, later)).events[0].text).toBe("Chaves devolvidas");
  // Encerrar por engano um contrato que já terminou também tem volta.
  await decideContract(admin, id, { action: "REABRIR", version: 4 }, later);
  expect(await getContract(admin, id, later)).toMatchObject({ situation: "VENCIDO" });
});

test("remover alguém da equipe solta os contratos e mantém o histórico", async () => {
  const { admin, manager } = await setup();
  const { id } = await addContract(admin, { ownerId: manager.userId });
  await prisma.user.update({ where: { id: manager.userId }, data: { name: "Beto" } });
  await addNote(manager, id, "Liguei");
  expect((await listAssignees(admin)).map((person) => person.name)).toContain("Beto");
  await removeMember(admin, manager.userId);
  const contract = await getContract(admin, id, now);
  expect(contract).toMatchObject({ owner: null, version: 2 });
  expect(contract.events.map((event) => event.authorName)).toContain("Beto");
  expect(contract.events[0].text).toBe("Responsável saiu da equipe");
});

test("não entrega o contrato a quem está sendo removido naquele instante", async () => {
  const { admin, manager } = await setup();
  let creating: Promise<unknown> = Promise.resolve();
  await prisma.$transaction(async (tx) => {
    await tx.membership.delete({ where: { userId: manager.userId } });
    creating = addContract(admin, { ownerId: manager.userId }).catch((error) => error);
    await new Promise((resolve) => setTimeout(resolve, 400));
  });
  expect(await creating).toMatchObject({ code: "INVALID" });
});

test("reenviar com correção depois de uma resposta perdida avisa, em vez de fingir que salvou", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const requestId = randomUUID();
  await createContract(actor, requestId, contractInput({ amount: "500" }));
  await expect(createContract(actor, requestId, contractInput({ amount: "650" }))).rejects.toMatchObject({ code: "CONFLICT" });
  expect(await prisma.contract.count()).toBe(1);
});

test("renovação por engano pode ser desfeita, e o início não invade o período anterior", async () => {
  const { admin, id } = await setup();
  await decideContract(admin, id, { action: "RENOVAR", version: 1, endsOn: "2028-12-31", amount: "9.000" }, now);
  await expect(updateContract(admin, id, 2, contractInput(), now)).rejects.toMatchObject({ code: "INVALID" });
  await decideContract(admin, id, { action: "DESFAZER_RENOVACAO", version: 2 }, now);
  expect(await getContract(admin, id, now)).toMatchObject({
    startsOn: "2027-01-01",
    endsOn: "2027-12-31",
    decideBy: "2027-11-01",
    money: { amountCents: 320000 },
    periods: [],
    actions: ["RENOVAR", "RENEGOCIAR", "ENCERRAR"],
  });
  // Depois que o novo período começa, não há mais o que desfazer.
  await decideContract(admin, id, { action: "RENOVAR", version: 3, endsOn: "2028-12-31", amount: "" }, now);
  const later = new Date("2028-02-01T15:00:00Z");
  await expect(decideContract(admin, id, { action: "DESFAZER_RENOVACAO", version: 4 }, later)).rejects.toMatchObject({ code: "INVALID" });
});

test("caractere nulo não derruba o cadastro nem a busca", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { id } = await addContract(actor, { title: "Alu\0guel", notes: "a\0b" });
  expect(await getContract(actor, id, now)).toMatchObject({ title: "Aluguel", notes: "ab" });
  expect((await listContracts(actor, { query: "\0" }, now)).total).toBe(1);
});

test("a demonstração pública não aceita links", async () => {
  await enterDemo("ADMIN");
  const demo: Actor = { userId: demoPeople.ADMIN.id, companyId: DEMO_COMPANY_ID, role: "ADMIN" };
  await expect(addContract(demo, { documentUrl: "https://exemplo.test" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  await addContract(demo);
});
