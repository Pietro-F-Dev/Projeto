import { beforeEach, expect, test } from "vitest";
import { findActor } from "../../src/server/actor";
import { prisma } from "../../src/server/db";
import { acceptInvite, createInvite, getInvite, listPendingInvites, revokeInvite } from "../../src/server/invites";
import { createCompanyWith, createUser, resetDb } from "./helpers";

beforeEach(resetDb);

test("aceitar convite dá o papel escolhido", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { token } = await createInvite(actor, "LEITOR");
  const user = await createUser();
  expect(await acceptInvite(user.id, token)).toEqual({ userId: user.id, companyId: actor.companyId, role: "LEITOR" });
});

test("o banco não guarda o código do link", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { id, token } = await createInvite(actor, "LEITOR");
  expect(JSON.stringify(await prisma.invite.findUnique({ where: { id } }))).not.toContain(token);
});

test("duas pessoas ao mesmo tempo: só uma entra", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { token } = await createInvite(actor, "GESTOR");
  const [a, b] = [await createUser(), await createUser()];
  const r = await Promise.allSettled([acceptInvite(a.id, token), acceptInvite(b.id, token)]);
  expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  expect(await prisma.membership.count({ where: { companyId: actor.companyId } })).toBe(2);
});

test("convite vale por 7 dias", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const now = new Date("2027-01-01T12:00:00Z");
  const { token } = await createInvite(actor, "LEITOR", now);
  expect(await getInvite(token, new Date("2027-01-08T11:59:59Z"))).not.toBeNull();
  expect(await getInvite(token, new Date("2027-01-08T12:00:00Z"))).toBeNull();
});

test("convite revogado não funciona", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { id, token } = await createInvite(actor, "LEITOR");
  await revokeInvite(actor, id);
  await expect(acceptInvite((await createUser()).id, token)).rejects.toMatchObject({ code: "INVITE_UNAVAILABLE" });
});

test("quem já tem empresa não troca, e o convite continua válido", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { user, actor: before } = await createCompanyWith("ADMIN");
  const { token } = await createInvite(actor, "LEITOR");
  await expect(acceptInvite(user.id, token)).rejects.toMatchObject({ code: "ALREADY_MEMBER" });
  expect(await findActor(user.id)).toEqual(before);
  expect(await getInvite(token)).not.toBeNull();
});

test("administrador de outra empresa não vê nem revoga convite", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { actor: outsider } = await createCompanyWith("ADMIN");
  const { id } = await createInvite(actor, "LEITOR");
  expect(await listPendingInvites(outsider)).toEqual([]);
  await expect(revokeInvite(outsider, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
});

test("gestor não convida", async () => {
  const { actor } = await createCompanyWith("GESTOR");
  await expect(createInvite(actor, "LEITOR")).rejects.toMatchObject({ code: "FORBIDDEN" });
});

