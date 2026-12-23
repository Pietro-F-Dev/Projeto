import { randomUUID } from "node:crypto";
import { beforeEach, expect, test } from "vitest";
import { findCustomers } from "../../src/server/customers";
import { prisma } from "../../src/server/db";
import { createOrder } from "../../src/server/orders";
import { createCompanyWith, openOrder, orderInput, resetDb } from "./helpers";

beforeEach(resetDb);

test("numera por empresa", async () => {
  const { actor: a } = await createCompanyWith("DONO");
  const { actor: b } = await createCompanyWith("ATENDENTE");
  expect(await openOrder(a)).toEqual({ number: 1 });
  expect(await openOrder(a)).toEqual({ number: 2 });
  expect(await openOrder(b)).toEqual({ number: 1 });
});

test("ordens simultâneas têm números diferentes", async () => {
  const { actor } = await createCompanyWith("DONO");
  const orders = await Promise.all(Array.from({ length: 5 }, () => openOrder(actor)));
  expect(orders.map((order) => order.number).sort()).toEqual([1, 2, 3, 4, 5]);
});

test("clique duplo cria uma ordem só", async () => {
  const { actor } = await createCompanyWith("DONO");
  const input = orderInput();
  const [first, second] = await Promise.all([createOrder(actor, input), createOrder(actor, input)]);
  expect(first).toEqual(second);
  expect(await prisma.order.count()).toBe(1);
  expect(await prisma.customer.count()).toBe(1);
  expect(await openOrder(actor)).toEqual({ number: 2 });
});

test("registra quem abriu e guarda o telefone só com dígitos", async () => {
  const { actor } = await createCompanyWith("ATENDENTE");
  await openOrder(actor);
  expect(await prisma.orderEvent.findMany()).toMatchObject([
    { type: "ABERTA", from: null, to: "RECEBIDO", authorId: actor.userId, companyId: actor.companyId },
  ]);
  expect((await prisma.customer.findFirstOrThrow()).phone).toBe("11987654321");
});

test("reaproveita cliente existente", async () => {
  const { actor } = await createCompanyWith("DONO");
  await openOrder(actor);
  const [customer] = await findCustomers(actor, "(11) 98765");
  await openOrder(actor, { customer: { id: customer.id } });
  expect(await prisma.customer.count()).toBe(1);
  expect(await prisma.order.count({ where: { customerId: customer.id } })).toBe(2);
});

test("recusa cliente de outra empresa", async () => {
  const { actor } = await createCompanyWith("DONO");
  const { actor: outsider } = await createCompanyWith("DONO");
  await openOrder(actor);
  const { id } = await prisma.customer.findFirstOrThrow();
  await expect(openOrder(outsider, { customer: { id } })).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(await prisma.order.count({ where: { companyId: outsider.companyId } })).toBe(0);
  expect(await findCustomers(outsider, "Carla")).toEqual([]);
});

test("recusa dados inválidos sem consumir número", async () => {
  const { actor } = await createCompanyWith("DONO");
  const device = { type: "Celular", brand: "Apple", model: "iPhone 12" };
  for (const invalid of [
    { issue: "   " },
    { device: { ...device, model: " " } },
    { customer: { name: " ", phone: "11987654321" } },
    { customer: { name: "Carla", phone: "98765-4321" } },
    { customer: { name: "Carla", phone: "11987654321", email: "sem-arroba" } },
    { requestId: "" },
  ])
    await expect(openOrder(actor, invalid)).rejects.toMatchObject({ code: "INVALID" });
  expect(await openOrder(actor)).toEqual({ number: 1 });
});

test("garantia liga a uma ordem entregue da mesma empresa", async () => {
  const { actor } = await createCompanyWith("DONO");
  const { actor: outsider } = await createCompanyWith("DONO");
  await openOrder(actor);
  await expect(openOrder(actor, { warrantyOfNumber: 1 })).rejects.toMatchObject({ code: "INVALID" });
  await prisma.order.updateMany({ data: { status: "ENTREGUE" } });
  expect(await openOrder(actor, { warrantyOfNumber: 1 })).toEqual({ number: 2 });
  await expect(openOrder(outsider, { warrantyOfNumber: 1 })).rejects.toMatchObject({ code: "NOT_FOUND" });
});

test("busca cliente por nome sem acento e ignora buscas curtas", async () => {
  const { actor } = await createCompanyWith("DONO");
  await openOrder(actor, { customer: { name: "João Conceição", phone: "1134567890" } });
  expect(await findCustomers(actor, "conceicao")).toMatchObject([{ name: "João Conceição" }]);
  expect(await findCustomers(actor, "jo")).toEqual([]);
  expect(await findCustomers(actor, "%%%")).toEqual([]);
});

test("técnico não abre ordem nem busca clientes", async () => {
  const { actor } = await createCompanyWith("TECNICO");
  await expect(openOrder(actor, { requestId: randomUUID() })).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(findCustomers(actor, "Carla")).rejects.toMatchObject({ code: "FORBIDDEN" });
});

test("encontra o cliente pelo telefone com código do país", async () => {
  const { actor } = await createCompanyWith("DONO");
  await openOrder(actor);
  expect(await findCustomers(actor, "+55 11 98765-4321")).toHaveLength(1);
});

test("quebra de linha conta como um caractere, como na tela", async () => {
  const { actor } = await createCompanyWith("DONO");
  await openOrder(actor, { issue: `${"a".repeat(998)}\r\n${"b".repeat(1001)}` });
  expect((await prisma.order.findFirstOrThrow()).issue).toBe(`${"a".repeat(998)}\n${"b".repeat(1001)}`);
});
