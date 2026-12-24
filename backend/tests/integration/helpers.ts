import { randomUUID } from "node:crypto";
import type { Actor, Role } from "../../src/domain/permissions";
import { prisma } from "../../src/server/db";
import { createContract, type ContractInput } from "../../src/server/contracts";

export async function resetDb(): Promise<void> {
  await prisma.$executeRawUnsafe(
    `TRUNCATE "index_rate", "quote", "contract_event", "contract_period", "contract", "user", "session", "account", "verification", "rateLimit", "company", "membership", "invite" CASCADE`,
  );
}

export function createUser(name = "Pessoa") {
  const id = randomUUID();
  return prisma.user.create({ data: { id, name, email: `${id}@exemplo.test` } });
}

export async function createCompanyWith(role: Role) {
  const user = await createUser();
  const company = await prisma.company.create({ data: { name: "Empresa", plan: "EMPRESA" } });
  await prisma.membership.create({ data: { userId: user.id, companyId: company.id, role } });
  const actor: Actor = { userId: user.id, companyId: company.id, role };
  return { user, company, actor };
}

export async function joinCompany(actor: Actor, role: Exclude<Role, "ADMIN">) {
  const user = await createUser();
  await prisma.membership.create({ data: { userId: user.id, companyId: actor.companyId, role } });
  return user;
}

export function contractInput(overrides: Partial<ContractInput> = {}): ContractInput {
  return {
    title: "Aluguel da loja",
    supplier: "Imobiliária São Bento",
    category: "IMOVEL",
    amount: "3.200,00",
    billing: "MENSAL",
    startsOn: "2027-01-01",
    endsOn: "2027-12-31",
    noticeDays: 60,
    autoRenews: true,
    ...overrides,
  };
}

export function addContract(actor: Actor, overrides?: Partial<ContractInput>) {
  return createContract(actor, randomUUID(), contractInput(overrides));
}
