import { beforeEach, expect, test } from "vitest";
import { findActor } from "../../src/server/actor";
import { createCompany, updateCompany } from "../../src/server/companies";
import { prisma } from "../../src/server/db";
import { createCompanyWith, createUser, resetDb } from "./helpers";

beforeEach(resetDb);

test("criar empresa torna o usuário administrador", async () => {
  const user = await createUser();
  const company = await createCompany(user.id, "  TechFix  ");
  expect(company.name).toBe("TechFix");
  expect(await findActor(user.id)).toEqual({ userId: user.id, companyId: company.id, role: "ADMIN" });
});

test("clique duplo cria uma única empresa", async () => {
  const user = await createUser();
  const r = await Promise.allSettled([createCompany(user.id, "A"), createCompany(user.id, "A")]);
  expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  expect(r.find((x) => x.status === "rejected")).toMatchObject({ reason: { code: "ALREADY_MEMBER" } });
  expect(await prisma.company.count()).toBe(1);
});

test("recusa nome só com espaços ou longo demais", async () => {
  const user = await createUser();
  await expect(createCompany(user.id, "   ")).rejects.toMatchObject({ code: "INVALID" });
  await expect(createCompany(user.id, "a".repeat(81))).rejects.toMatchObject({ code: "INVALID" });
});

test("usuário sem empresa não tem acesso interno", async () => {
  expect(await findActor((await createUser()).id)).toBeNull();
});

test("administrador altera só a própria empresa", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { company: other } = await createCompanyWith("ADMIN");
  expect(await updateCompany(actor, { name: "Nova", phone: " 11 99999-0000 " })).toMatchObject({
    name: "Nova",
    phone: "11 99999-0000",
  });
  expect((await prisma.company.findUniqueOrThrow({ where: { id: other.id } })).name).toBe("Empresa");
});

test("leitor não altera a empresa", async () => {
  const { actor } = await createCompanyWith("LEITOR");
  await expect(updateCompany(actor, { name: "X" })).rejects.toMatchObject({ code: "FORBIDDEN" });
});
