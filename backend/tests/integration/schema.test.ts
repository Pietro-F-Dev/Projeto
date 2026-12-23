import { beforeEach, expect, test } from "vitest";
import { prisma } from "../../src/server/db";
import { createCompanyWith, resetDb } from "./helpers";

beforeEach(resetDb);

test("um usuário não pode ter duas empresas", async () => {
  const { user } = await createCompanyWith("ADMIN");
  const other = await prisma.company.create({ data: { name: "Outra" } });
  await expect(
    prisma.membership.create({ data: { userId: user.id, companyId: other.id, role: "LEITOR" } }),
  ).rejects.toMatchObject({ code: "P2002" });
});

test("guarda acentos e emojis", async () => {
  const { id } = await prisma.company.create({ data: { name: "Eletrônica São João 🔧" } });
  expect((await prisma.company.findUniqueOrThrow({ where: { id } })).name).toBe("Eletrônica São João 🔧");
});
