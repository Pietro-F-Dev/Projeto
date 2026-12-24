import { randomUUID } from "node:crypto";
import { beforeEach, expect, test } from "vitest";
import { createCompany } from "../../src/server/companies";
import { createContract } from "../../src/server/contracts";
import { prisma } from "../../src/server/db";
import { importContracts } from "../../src/server/import";
import { acceptInvite, createInvite, listPendingInvites, revokeInvite } from "../../src/server/invites";
import { changePlan, getPlanUsage } from "../../src/server/plans";
import type { Actor } from "../../src/domain/permissions";
import { addContract, contractInput, createUser, resetDb } from "./helpers";

beforeEach(resetDb);

async function freeCompany(): Promise<Actor> {
  const user = await createUser();
  const { id } = await createCompany(user.id, "Padaria");
  return { userId: user.id, companyId: id, role: "ADMIN" };
}

/** Direto no banco, para o teste não gastar tempo com a tela de cada contrato. */
async function fill(actor: Actor, count: number) {
  const { id } = await addContract(actor);
  const model = await prisma.contract.findUniqueOrThrow({ where: { id } });
  await prisma.contract.createMany({
    data: Array.from({ length: count - 1 }, () => ({ ...model, id: randomUUID(), requestId: randomUUID() })),
  });
}

test("empresa nova começa no Grátis, que para em 15 contratos ativos", async () => {
  const actor = await freeCompany();
  await fill(actor, 15);
  expect(await getPlanUsage(actor)).toEqual({ plan: "GRATIS", people: 1, contracts: 15 });
  await expect(addContract(actor)).rejects.toThrow("O plano Grátis vai até 15 contratos ativos");
  await changePlan(actor, "PRO");
  await addContract(actor);
  expect((await getPlanUsage(actor)).contracts).toBe(16);
});

test("contrato encerrado que já terminou libera a vaga", async () => {
  const actor = await freeCompany();
  await fill(actor, 15);
  const { id } = await prisma.contract.findFirstOrThrow();
  await prisma.contract.update({ where: { id }, data: { decision: "ENCERRAR", endsOn: new Date("2020-01-01") } });
  await addContract(actor);
});

test("o mesmo envio repetido no limite devolve o contrato já criado", async () => {
  const actor = await freeCompany();
  await fill(actor, 14);
  const requestId = randomUUID();
  const first = await createContract(actor, requestId, contractInput());
  expect(await createContract(actor, requestId, contractInput())).toEqual(first);
});

test("dois cadastros ao mesmo tempo não passam do limite", async () => {
  const actor = await freeCompany();
  await fill(actor, 14);
  const results = await Promise.allSettled([addContract(actor), addContract(actor), addContract(actor)]);
  expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(1);
  expect((await getPlanUsage(actor)).contracts).toBe(15);
});

test("a planilha que não cabe no plano não grava nada", async () => {
  const actor = await freeCompany();
  await fill(actor, 14);
  const line = (name: string) => `${name};Fornecedor;01/01/2099;31/12/2099;30;Sim`;
  const sheet = ["Nome;Fornecedor;Início;Fim;Dias de aviso;Renova sozinho", line("A"), line("B")].join("\n");
  await expect(importContracts(actor, sheet)).rejects.toThrow("15 contratos ativos");
  expect(await prisma.contract.count()).toBe(14);
});

test("convite aberto ocupa vaga, e revogar libera", async () => {
  const actor = await freeCompany();
  await createInvite(actor, "LEITOR");
  await expect(createInvite(actor, "LEITOR")).rejects.toThrow("O plano Grátis vai até 2 pessoas");
  const [pending] = await listPendingInvites(actor);
  await revokeInvite(actor, pending.id);
  const { token } = await createInvite(actor, "GESTOR");
  const beto = await createUser();
  await acceptInvite(beto.id, token);
  expect((await getPlanUsage(actor)).people).toBe(2);
});

test("não desce para um plano em que o uso não cabe, e só o administrador troca", async () => {
  const actor = await freeCompany();
  await changePlan(actor, "PRO");
  await fill(actor, 16);
  await expect(changePlan(actor, "GRATIS")).rejects.toMatchObject({ code: "INVALID" });
  await expect(changePlan({ ...actor, role: "GESTOR" }, "EMPRESA")).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(getPlanUsage({ ...actor, role: "LEITOR" })).rejects.toMatchObject({ code: "FORBIDDEN" });
});
