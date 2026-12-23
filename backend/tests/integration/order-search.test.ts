import { beforeEach, expect, test } from "vitest";
import type { Actor } from "../../src/domain/permissions";
import { prisma } from "../../src/server/db";
import { getBoard, searchOrders } from "../../src/server/order-search";
import { assignOrder } from "../../src/server/orders";
import { createCompanyWith, joinCompany, openOrder, resetDb } from "./helpers";

beforeEach(resetDb);

async function setup() {
  const { actor: owner } = await createCompanyWith("DONO");
  const user = await joinCompany(owner, "TECNICO");
  const tech: Actor = { userId: user.id, companyId: owner.companyId, role: "TECNICO" };
  await openOrder(owner, { customer: { name: "João Conceição", phone: "(11) 98765-4321" } });
  await openOrder(owner, {
    customer: { name: "Marta", phone: "(21) 3456-7890" },
    device: { type: "Notebook", brand: "Dell", model: "Bateria 50% X_1", serial: "ZX9" },
  });
  return { owner, tech };
}

const numbers = async (actor: Actor, query: string) =>
  (await searchOrders(actor, { query })).orders.map((order) => order.number);

test("painel agrupa por etapa e não mostra encerradas nem outra empresa", async () => {
  const { owner } = await setup();
  const { actor: outsider } = await createCompanyWith("DONO");
  await openOrder(outsider);
  await openOrder(owner);
  await prisma.order.updateMany({
    where: { companyId: owner.companyId, number: 2 },
    data: { status: "ENTREGUE" },
  });
  const board = await getBoard(owner);
  expect(board.map(({ status, total }) => [status, total])).toEqual([
    ["RECEBIDO", 2],
    ["EM_ANALISE", 0],
    ["AGUARDANDO_APROVACAO", 0],
    ["EM_CONSERTO", 0],
    ["PRONTO", 0],
    ["DEVOLUCAO_PENDENTE", 0],
  ]);
  expect(board[0].orders).toMatchObject([
    { number: 1, deviceName: "Apple iPhone 12", customerName: "João Conceição", assigneeName: null },
    { number: 3 },
  ]);
});

test("mostra a idade e destaca aprovação parada há 3 dias", async () => {
  const { owner } = await setup();
  const now = new Date("2027-01-10T12:00:00Z");
  await prisma.order.updateMany({
    data: {
      status: "AGUARDANDO_APROVACAO",
      createdAt: new Date("2027-01-05T12:00:00Z"),
      statusSince: new Date("2027-01-07T12:00:00Z"),
    },
  });
  await prisma.order.updateMany({
    where: { number: 2 },
    data: { statusSince: new Date("2027-01-07T12:00:01Z") },
  });
  const orders = (await getBoard(owner, now))[2].orders;
  expect(orders).toMatchObject([
    { number: 1, ageDays: 5, stale: true },
    { number: 2, ageDays: 5, stale: false },
  ]);
});

test("busca por número, cliente, telefone e aparelho", async () => {
  const { owner } = await setup();
  expect(await numbers(owner, "#1")).toEqual([1]);
  expect(await numbers(owner, " #2 ")).toEqual([2]);
  // Sem o "#", o número também pode ser parte do modelo: iPhone 12.
  expect(await numbers(owner, "2")).toEqual([2, 1]);
  expect(await numbers(owner, "joao")).toEqual([1]);
  expect(await numbers(owner, "(11) 98765")).toEqual([1]);
  expect(await numbers(owner, "IPHONE")).toEqual([1]);
  expect(await numbers(owner, "zx9")).toEqual([2]);
  expect(await numbers(owner, "")).toEqual([2, 1]);
  expect(await numbers(owner, "#")).toEqual([]);
  expect(await numbers(owner, "99999999999999")).toEqual([]);
});

test("técnico não busca por cliente nem telefone", async () => {
  const { tech } = await setup();
  expect(await numbers(tech, "joao")).toEqual([]);
  expect(await numbers(tech, "98765")).toEqual([]);
  expect(await numbers(tech, "iphone")).toEqual([1]);
  expect(await numbers(tech, "#2")).toEqual([2]);
});

test("símbolos na busca são texto comum", async () => {
  const { owner } = await setup();
  expect(await numbers(owner, "%")).toEqual([2]);
  expect(await numbers(owner, "_")).toEqual([2]);
  expect(await numbers(owner, "a%e")).toEqual([]);
});

test("não encontra ordens de outra empresa", async () => {
  await setup();
  const { actor: outsider } = await createCompanyWith("DONO");
  for (const query of ["", "#1", "joao", "98765", "iphone"])
    expect(await numbers(outsider, query)).toEqual([]);
});

test("filtra por etapa e pelas minhas", async () => {
  const { owner, tech } = await setup();
  await assignOrder(tech, 2, { userId: tech.userId, version: 1 });
  await prisma.order.updateMany({ where: { number: 1 }, data: { status: "DEVOLVIDO" } });
  expect((await searchOrders(tech, { mine: true })).orders.map((order) => order.number)).toEqual([2]);
  expect((await searchOrders(owner, { mine: true })).orders).toEqual([]);
  expect((await searchOrders(owner, { status: "DEVOLVIDO" })).orders).toMatchObject([{ number: 1 }]);
});

test("pagina de 30 em 30 e corrige página impossível", async () => {
  const { actor } = await createCompanyWith("DONO");
  expect(await searchOrders(actor, {})).toEqual({ orders: [], page: 1, pages: 1, total: 0 });
  await Promise.all(Array.from({ length: 31 }, () => openOrder(actor)));
  const first = await searchOrders(actor, {});
  expect(first).toMatchObject({ page: 1, pages: 2 });
  expect(first.orders).toHaveLength(30);
  expect(first.orders[0].number).toBe(31);
  expect((await searchOrders(actor, { page: 2 })).orders).toMatchObject([{ number: 1 }]);
  for (const page of [99, 1e20]) expect((await searchOrders(actor, { page })).page).toBe(2);
  for (const page of [0, -3, NaN, 1.5]) expect((await searchOrders(actor, { page })).page).toBe(1);
});

test("busca aceita telefone com código do país", async () => {
  const { owner } = await setup();
  expect(await numbers(owner, "+55 11 98765-4321")).toEqual([1]);
});

test("painel e busca não entregam o contato ao técnico", async () => {
  const { tech } = await setup();
  const seen = JSON.stringify([await getBoard(tech), await searchOrders(tech, {})]);
  expect(seen).toContain("João Conceição");
  expect(seen).not.toMatch(/98765|34567890|carla@/);
});
