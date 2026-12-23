import { beforeEach, expect, test } from "vitest";
import { findActor } from "../../src/server/actor";
import { prisma } from "../../src/server/db";
import { listTeam, removeMember } from "../../src/server/team";
import { createCompanyWith, joinCompany, resetDb } from "./helpers";

beforeEach(resetDb);

test("lista só a própria equipe", async () => {
  const { actor, user } = await createCompanyWith("DONO");
  await createCompanyWith("DONO");
  expect((await listTeam(actor)).map((m) => m.userId)).toEqual([user.id]);
});

test("pessoa removida perde o acesso, mas a conta permanece", async () => {
  const { actor } = await createCompanyWith("DONO");
  const tech = await joinCompany(actor, "TECNICO");
  await removeMember(actor, tech.id);
  expect(await findActor(tech.id)).toBeNull();
  expect(await prisma.user.findUnique({ where: { id: tech.id } })).not.toBeNull();
});

test("o dono não pode ser removido", async () => {
  const { actor } = await createCompanyWith("DONO");
  await expect(removeMember(actor, actor.userId)).rejects.toMatchObject({ code: "INVALID" });
});

test("não remove pessoa de outra empresa", async () => {
  const { actor } = await createCompanyWith("DONO");
  const { user } = await createCompanyWith("TECNICO");
  await expect(removeMember(actor, user.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(await findActor(user.id)).not.toBeNull();
});

test("técnico não vê nem gerencia a equipe", async () => {
  const { actor } = await createCompanyWith("TECNICO");
  await expect(listTeam(actor)).rejects.toMatchObject({ code: "FORBIDDEN" });
});

