import { randomUUID } from "node:crypto";
import { beforeEach, expect, test } from "vitest";
import { DEMO_COMPANY_ID, demoPeople } from "../../src/domain/demo";
import { changePassword, deleteAccount, deleteCompany, renameUser } from "../../src/server/account";
import { findActor } from "../../src/server/actor";
import { auth } from "../../src/server/auth";
import { prisma } from "../../src/server/db";
import { addContract, createCompanyWith, joinCompany, resetDb } from "./helpers";

const PASSWORD = "senha-segura-1";

beforeEach(resetDb);

async function givePassword(userId: string) {
  const { password } = await auth.$context;
  await prisma.account.create({
    data: { id: randomUUID(), accountId: userId, providerId: "credential", userId, password: await password.hash(PASSWORD) },
  });
}

async function openSession(userId: string) {
  const token = randomUUID();
  await prisma.session.create({ data: { id: randomUUID(), token, userId, expiresAt: new Date(Date.now() + 1e8) } });
  return token;
}

async function admin() {
  const created = await createCompanyWith("ADMIN");
  await givePassword(created.user.id);
  return created;
}

const signIn = (email: string, password: string) => auth.api.signInEmail({ body: { email, password } });

test("troca o nome, sem aceitar vazio", async () => {
  const { user } = await admin();
  await renameUser(user.id, "  Ana Souza ");
  expect((await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).name).toBe("Ana Souza");
  await expect(renameUser(user.id, "  ")).rejects.toMatchObject({ code: "INVALID" });
});

test("trocar a senha exige a atual e encerra as outras sessões", async () => {
  const { user } = await admin();
  const here = await openSession(user.id);
  await openSession(user.id);
  await expect(changePassword(user.id, here, { current: "errada-12345", next: "outra-senha-1" })).rejects.toMatchObject({ code: "INVALID" });
  await expect(changePassword(user.id, here, { current: PASSWORD, next: "curta" })).rejects.toMatchObject({ code: "INVALID" });
  await changePassword(user.id, here, { current: PASSWORD, next: "outra-senha-1" });
  expect((await prisma.session.findMany()).map(({ token }) => token)).toEqual([here]);
  await expect(signIn(user.email, PASSWORD)).rejects.toThrow();
  expect((await signIn(user.email, "outra-senha-1")).user.id).toBe(user.id);
});

test("a senha atual não pode ser adivinhada: a sexta tentativa em um minuto é barrada", async () => {
  const { user } = await admin();
  const attempt = () => changePassword(user.id, "x", { current: "errada-12345", next: "outra-senha-1" });
  for (let i = 0; i < 5; i++) await expect(attempt()).rejects.toThrow("não confere");
  await expect(attempt()).rejects.toThrow("Muitas tentativas");
  // Nem a senha certa passa enquanto o bloqueio vale.
  await expect(changePassword(user.id, "x", { current: PASSWORD, next: "outra-senha-1" })).rejects.toThrow("Muitas tentativas");
});

test("quem sai de uma empresa que continua some do cadastro, e o histórico fica sem o nome", async () => {
  const { actor } = await admin();
  const beto = await joinCompany(actor, "GESTOR");
  await givePassword(beto.id);
  await openSession(beto.id);
  const { id } = await addContract({ ...actor, userId: beto.id, role: "GESTOR" }, { ownerId: beto.id });
  await expect(deleteAccount(beto.id, "errada-12345")).rejects.toMatchObject({ code: "INVALID" });
  await deleteAccount(beto.id, PASSWORD);
  const left = await prisma.user.findUniqueOrThrow({ where: { id: beto.id }, include: { sessions: true, accounts: true } });
  expect(left).toMatchObject({ name: "Conta excluída", sessions: [], accounts: [] });
  expect(left.email).not.toBe(beto.email);
  expect(await findActor(beto.id)).toBeNull();
  expect((await prisma.contract.findUniqueOrThrow({ where: { id } })).ownerId).toBeNull();
});

test("quem não deixou nada é apagado por inteiro", async () => {
  const { actor } = await admin();
  const bia = await joinCompany(actor, "LEITOR");
  await givePassword(bia.id);
  await deleteAccount(bia.id, PASSWORD);
  expect(await prisma.user.findUnique({ where: { id: bia.id } })).toBeNull();
});

test("o administrador precisa excluir a empresa antes da conta", async () => {
  const { user, company } = await admin();
  await expect(deleteAccount(user.id, PASSWORD)).rejects.toMatchObject({ code: "INVALID" });
  expect(await prisma.company.findUnique({ where: { id: company.id } })).not.toBeNull();
});

test("excluir a empresa apaga tudo dela e nada das outras", async () => {
  const { actor, user, company } = await admin();
  const other = await createCompanyWith("ADMIN");
  await addContract(actor);
  await addContract(other.actor);
  const wrong = { name: "Outra", password: PASSWORD, withAccount: false };
  await expect(deleteCompany(actor, wrong)).rejects.toMatchObject({ code: "INVALID" });
  await deleteCompany(actor, { ...wrong, name: ` ${company.name} ` });
  expect((await prisma.company.findMany()).map(({ id }) => id)).toEqual([other.company.id]);
  expect((await prisma.contract.findMany()).map(({ companyId }) => companyId)).toEqual([other.company.id]);
  expect(await prisma.contractEvent.count({ where: { companyId: company.id } })).toBe(0);
  expect(await prisma.user.findUnique({ where: { id: user.id } })).not.toBeNull();
});

test("excluir a empresa pode levar a conta junto", async () => {
  const { actor, user, company } = await admin();
  await addContract(actor);
  await deleteCompany(actor, { name: company.name, password: PASSWORD, withAccount: true });
  expect(await prisma.user.findUnique({ where: { id: user.id } })).toBeNull();
});

test("só o administrador exclui a empresa, e a demonstração não muda", async () => {
  const { actor } = await createCompanyWith("GESTOR");
  const input = { name: "Empresa", password: PASSWORD, withAccount: false };
  await expect(deleteCompany(actor, input)).rejects.toMatchObject({ code: "FORBIDDEN" });
  const demo = demoPeople.ADMIN.id;
  await expect(deleteCompany({ userId: demo, companyId: DEMO_COMPANY_ID, role: "ADMIN" }, input)).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(renameUser(demo, "X")).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(changePassword(demo, "x", { current: PASSWORD, next: "outra-senha-1" })).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(deleteAccount(demo, PASSWORD)).rejects.toMatchObject({ code: "FORBIDDEN" });
});
