import { beforeEach, expect, test } from "vitest";
import { findActor } from "../../src/server/actor";
import { prisma } from "../../src/server/db";
import { listTeam, removeMember } from "../../src/server/team";
import { createCompanyWith, joinCompany, resetDb } from "./helpers";

beforeEach(resetDb);

test("lista só a própria equipe", async () => {
  const { actor, user } = await createCompanyWith("ADMIN");
  await createCompanyWith("ADMIN");
  expect((await listTeam(actor)).map((m) => m.userId)).toEqual([user.id]);
});

test("pessoa removida perde o acesso, mas a conta permanece", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const tech = await joinCompany(actor, "LEITOR");
  await removeMember(actor, tech.id);
  expect(await findActor(tech.id)).toBeNull();
  expect(await prisma.user.findUnique({ where: { id: tech.id } })).not.toBeNull();
});

test("o administrador não pode ser removido", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  await expect(removeMember(actor, actor.userId)).rejects.toMatchObject({ code: "INVALID" });
});

test("não remove pessoa de outra empresa", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { user } = await createCompanyWith("LEITOR");
  await expect(removeMember(actor, user.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(await findActor(user.id)).not.toBeNull();
});

test("leitor não vê nem gerencia a equipe", async () => {
  const { actor } = await createCompanyWith("LEITOR");
  await expect(listTeam(actor)).rejects.toMatchObject({ code: "FORBIDDEN" });
});

