import { beforeEach, expect, test } from "vitest";
import type { OrderStatus } from "../../src/domain/order-status";
import type { Actor } from "../../src/domain/permissions";
import { prisma } from "../../src/server/db";
import {
  addNote,
  assignOrder,
  changeStatus,
  getOrder,
  listAssignees,
  saveDiagnosis,
} from "../../src/server/orders";
import { removeMember } from "../../src/server/team";
import { createCompanyWith, joinCompany, openOrder, resetDb } from "./helpers";

beforeEach(resetDb);

async function setup() {
  const { actor: owner } = await createCompanyWith("DONO");
  const user = await joinCompany(owner, "TECNICO");
  const tech: Actor = { userId: user.id, companyId: owner.companyId, role: "TECNICO" };
  await openOrder(owner);
  return { owner, tech };
}

const force = (status: OrderStatus) => prisma.order.updateMany({ data: { status } });

test("muda de etapa e registra", async () => {
  const { tech } = await setup();
  const before = await getOrder(tech, 1);
  expect(before.actions).toEqual(["EM_ANALISE", "DEVOLUCAO_PENDENTE"]);
  await changeStatus(tech, 1, { to: "EM_ANALISE", version: 1 });
  const after = await getOrder(tech, 1);
  expect(after).toMatchObject({ status: "EM_ANALISE", version: 2 });
  expect(after.statusSince.getTime()).toBeGreaterThan(before.statusSince.getTime());
  expect(after.events[0]).toMatchObject({
    type: "ETAPA",
    from: "RECEBIDO",
    to: "EM_ANALISE",
    authorName: "Pessoa",
  });
});

test("mudanças simultâneas: só uma vale, e a outra é avisada", async () => {
  const { owner, tech } = await setup();
  const results = await Promise.allSettled([
    changeStatus(owner, 1, { to: "EM_ANALISE", version: 1 }),
    changeStatus(tech, 1, { to: "EM_ANALISE", version: 1 }),
  ]);
  expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
  expect(results.find((result) => result.status === "rejected")).toMatchObject({
    reason: { code: "CONFLICT" },
  });
  expect(await prisma.orderEvent.count({ where: { type: "ETAPA" } })).toBe(1);
});

test("tela desatualizada recebe aviso de conflito, não de etapa inválida", async () => {
  const { owner } = await setup();
  await changeStatus(owner, 1, { to: "EM_ANALISE", version: 1 });
  await expect(changeStatus(owner, 1, { to: "EM_ANALISE", version: 1 })).rejects.toMatchObject({
    code: "CONFLICT",
  });
  await expect(saveDiagnosis(owner, 1, { text: "Tela", version: 1 })).rejects.toMatchObject({
    code: "CONFLICT",
  });
});

test("recusa salto de etapa e mudança que depende do orçamento", async () => {
  const { owner } = await setup();
  await expect(changeStatus(owner, 1, { to: "PRONTO", version: 1 })).rejects.toMatchObject({ code: "INVALID" });
  await force("EM_ANALISE");
  for (const to of ["AGUARDANDO_APROVACAO", "EM_CONSERTO"] as const)
    await expect(changeStatus(owner, 1, { to, version: 1 })).rejects.toMatchObject({ code: "INVALID" });
  await expect(
    changeStatus(owner, 1, { to: "INVENTADA" as OrderStatus, version: 1 }),
  ).rejects.toMatchObject({ code: "INVALID" });
});

test("técnico conclui, mas só o atendimento entrega", async () => {
  const { owner, tech } = await setup();
  await force("EM_CONSERTO");
  await changeStatus(tech, 1, { to: "PRONTO", version: 1 });
  await expect(changeStatus(tech, 1, { to: "ENTREGUE", version: 2 })).rejects.toMatchObject({ code: "FORBIDDEN" });
  await changeStatus(owner, 1, { to: "ENTREGUE", version: 2 });
  expect(await getOrder(owner, 1)).toMatchObject({ status: "ENTREGUE", actions: [] });
});

test("devolver sem conserto exige motivo", async () => {
  const { tech } = await setup();
  await expect(
    changeStatus(tech, 1, { to: "DEVOLUCAO_PENDENTE", version: 1, reason: "  " }),
  ).rejects.toMatchObject({ code: "INVALID" });
  await changeStatus(tech, 1, { to: "DEVOLUCAO_PENDENTE", version: 1, reason: "Placa sem reparo" });
  expect((await getOrder(tech, 1)).events[0].text).toBe("Placa sem reparo");
});

test("técnico não recebe o contato do cliente", async () => {
  const { owner, tech } = await setup();
  const forTech = await getOrder(tech, 1);
  expect(forTech.customer).toEqual({ name: "Carla Souza" });
  expect(JSON.stringify(forTech)).not.toMatch(/98765|carla@/);
  expect((await getOrder(owner, 1)).customer.contact).toEqual({
    phone: "11987654321",
    email: "carla@exemplo.test",
  });
});

test("ordem de outra empresa não existe para quem é de fora", async () => {
  await setup();
  const { actor: outsider } = await createCompanyWith("DONO");
  const attempts = [
    getOrder(outsider, 1),
    changeStatus(outsider, 1, { to: "EM_ANALISE", version: 1 }),
    assignOrder(outsider, 1, { userId: outsider.userId, version: 1 }),
    saveDiagnosis(outsider, 1, { text: "x", version: 1 }),
    addNote(outsider, 1, "x"),
  ];
  for (const attempt of await Promise.allSettled(attempts))
    expect(attempt).toMatchObject({ status: "rejected", reason: { code: "NOT_FOUND" } });
  expect(await prisma.order.findFirstOrThrow()).toMatchObject({ version: 1, status: "RECEBIDO" });
});

test("número impossível é tratado como ordem inexistente", async () => {
  const { owner } = await setup();
  for (const number of [0, -1, 1.5, NaN, 99_999_999_999])
    await expect(getOrder(owner, number)).rejects.toMatchObject({ code: "NOT_FOUND" });
});

test("define e retira o responsável, que precisa ser da equipe", async () => {
  const { owner, tech } = await setup();
  const { user: stranger } = await createCompanyWith("TECNICO");
  expect((await listAssignees(owner)).map((person) => person.id).sort()).toEqual(
    [owner.userId, tech.userId].sort(),
  );
  await assignOrder(owner, 1, { userId: tech.userId, version: 1 });
  expect((await getOrder(owner, 1)).assignee?.id).toBe(tech.userId);
  await expect(assignOrder(owner, 1, { userId: stranger.id, version: 2 })).rejects.toMatchObject({
    code: "INVALID",
  });
  await assignOrder(owner, 1, { userId: null, version: 2 });
  expect((await getOrder(owner, 1)).assignee).toBeNull();
});

test("remover alguém da equipe solta as ordens abertas e mantém o histórico", async () => {
  const { owner, tech } = await setup();
  await openOrder(owner);
  await assignOrder(tech, 1, { userId: tech.userId, version: 1 });
  await assignOrder(tech, 2, { userId: tech.userId, version: 1 });
  await prisma.order.updateMany({ where: { number: 2 }, data: { status: "ENTREGUE" } });
  await prisma.user.update({ where: { id: tech.userId }, data: { name: "Beto" } });
  await removeMember(owner, tech.userId);
  const open = await getOrder(owner, 1);
  expect(open).toMatchObject({ assignee: null, version: 3 });
  expect(open.events.map((event) => event.authorName)).toContain("Beto");
  expect((await getOrder(owner, 2)).assignee?.name).toBe("Beto");
});

test("ordem encerrada só aceita nota", async () => {
  const { owner } = await setup();
  await force("ENTREGUE");
  await expect(saveDiagnosis(owner, 1, { text: "x", version: 1 })).rejects.toMatchObject({ code: "INVALID" });
  await expect(assignOrder(owner, 1, { userId: owner.userId, version: 1 })).rejects.toMatchObject({ code: "INVALID" });
  await addNote(owner, 1, "Cliente elogiou");
  expect((await getOrder(owner, 1)).events[0]).toMatchObject({ type: "NOTA", text: "Cliente elogiou" });
});

test("guarda diagnóstico e recusa texto vazio ou longo demais", async () => {
  const { tech } = await setup();
  await saveDiagnosis(tech, 1, { text: "  Trocar tela ", version: 1 });
  expect(await getOrder(tech, 1)).toMatchObject({ diagnosis: "Trocar tela", version: 2 });
  for (const text of [" ", "a".repeat(2001)]) {
    await expect(saveDiagnosis(tech, 1, { text, version: 2 })).rejects.toMatchObject({ code: "INVALID" });
    await expect(addNote(tech, 1, text)).rejects.toMatchObject({ code: "INVALID" });
  }
});

test("não atribui a quem está sendo removido naquele instante", async () => {
  const { owner, tech } = await setup();
  let assigning: Promise<unknown> = Promise.resolve();
  await prisma.$transaction(async (tx) => {
    await tx.membership.delete({ where: { userId: tech.userId } });
    assigning = assignOrder(owner, 1, { userId: tech.userId, version: 1 }).catch((error) => error);
    await new Promise((resolve) => setTimeout(resolve, 400));
  });
  expect(await assigning).toMatchObject({ code: "INVALID" });
  expect((await getOrder(owner, 1)).assignee).toBeNull();
});
