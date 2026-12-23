import { randomUUID } from "node:crypto";
import type { Actor, Role } from "../../src/domain/permissions";
import { prisma } from "../../src/server/db";
import { createOrder, type CreateOrderInput } from "../../src/server/orders";

export async function resetDb(): Promise<void> {
  await prisma.$executeRawUnsafe(
    `TRUNCATE "order_event", "service_order", "device", "customer", "user", "session", "account", "verification", "rateLimit", "company", "membership", "invite" CASCADE`,
  );
}

export function createUser(name = "Pessoa") {
  const id = randomUUID();
  return prisma.user.create({ data: { id, name, email: `${id}@exemplo.test` } });
}

export async function createCompanyWith(role: Role) {
  const user = await createUser();
  const company = await prisma.company.create({ data: { name: "Empresa" } });
  await prisma.membership.create({ data: { userId: user.id, companyId: company.id, role } });
  const actor: Actor = { userId: user.id, companyId: company.id, role };
  return { user, company, actor };
}

export async function joinCompany(actor: Actor, role: Exclude<Role, "DONO">) {
  const user = await createUser();
  await prisma.membership.create({ data: { userId: user.id, companyId: actor.companyId, role } });
  return user;
}

export function orderInput(overrides: Partial<CreateOrderInput> = {}): CreateOrderInput {
  return {
    requestId: randomUUID(),
    customer: { name: "Carla Souza", phone: "(11) 98765-4321", email: "carla@exemplo.test" },
    device: { type: "Celular", brand: "Apple", model: "iPhone 12" },
    issue: "Tela trincada",
    ...overrides,
  };
}

export function openOrder(actor: Actor, overrides?: Partial<CreateOrderInput>) {
  return createOrder(actor, orderInput(overrides));
}
