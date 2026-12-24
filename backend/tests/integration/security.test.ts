import { beforeEach, expect, test } from "vitest";
import { getContract, updateContract, addNote, decideContract } from "../../src/server/contracts";
import { prisma } from "../../src/server/db";
import { handleAuth } from "../../src/server/auth";
import { enterDemo } from "../../src/server/demo";
import { limitPerMinute } from "../../src/server/rate-limit";
import { DEMO_COMPANY_ID, demoPeople } from "../../src/domain/demo";
import { createInvite, listPendingInvites, revokeInvite } from "../../src/server/invites";
import { addQuote, deleteQuote, listQuotes } from "../../src/server/quotes";
import { addReminder, deleteReminder, setReminderDone } from "../../src/server/reminders";
import { removeMember } from "../../src/server/team";
import type { Actor } from "../../src/domain/permissions";
import { addContract, contractInput, createCompanyWith, joinCompany, resetDb } from "./helpers";

beforeEach(resetDb);

const quote = { supplier: "Outro", amount: "100,00", billing: "MENSAL" as const };
const reminder = { text: "Ligar", date: "2099-01-01" };

async function victim() {
  const { actor } = await createCompanyWith("ADMIN");
  const { id } = await addContract(actor);
  return {
    actor,
    contract: id,
    quote: (await addQuote(actor, id, quote)).id,
    reminder: (await addReminder(actor, id, reminder)).id,
    invite: (await createInvite(actor, "LEITOR")).id,
  };
}

const snapshot = async (companyId: string) =>
  JSON.stringify([
    await prisma.contract.findMany({ where: { companyId }, orderBy: { id: "asc" } }),
    await prisma.contractEvent.findMany({ where: { companyId }, orderBy: { id: "asc" } }),
    await prisma.quote.findMany({ where: { companyId } }),
    await prisma.reminder.findMany({ where: { companyId } }),
    await prisma.invite.findMany({ where: { companyId } }),
    await prisma.membership.findMany({ where: { companyId } }),
  ]);

test("o administrador de uma empresa não lê nem altera nada de outra, mesmo sabendo os códigos", async () => {
  const target = await victim();
  const member = await joinCompany(target.actor, "GESTOR");
  const { actor: thief } = await createCompanyWith("ADMIN");
  const before = await snapshot(target.actor.companyId);

  expect(await getContract(thief, target.contract).catch(() => null)).toBeNull();
  expect(await listQuotes(thief, target.contract)).toEqual([]);
  const attacks: [string, () => Promise<unknown>][] = [
    ["editar", () => updateContract(thief, target.contract, 1, contractInput({ title: "Meu" }))],
    ["decidir", () => decideContract(thief, target.contract, { action: "ENCERRAR", version: 1 })],
    ["anotar", () => addNote(thief, target.contract, "invadido")],
    ["propor", () => addQuote(thief, target.contract, quote)],
    ["apagar proposta", () => deleteQuote(thief, target.quote)],
    ["lembrar", () => addReminder(thief, target.contract, reminder)],
    ["concluir lembrete", () => setReminderDone(thief, target.reminder, true)],
    ["apagar lembrete", () => deleteReminder(thief, target.reminder)],
    ["revogar convite", () => revokeInvite(thief, target.invite)],
    ["remover pessoa", () => removeMember(thief, member.id)],
    ["pôr pessoa de fora como responsável", () => addContract(thief, { ownerId: member.id })],
  ];
  for (const [name, attack] of attacks) await expect(attack(), name).rejects.toMatchObject({ name: "AppError" });
  expect(await snapshot(target.actor.companyId)).toBe(before);
});

test("um filtro no lugar do código não apaga tudo de uma vez", async () => {
  const target = await victim();
  await addReminder(target.actor, target.contract, reminder);
  await joinCompany(target.actor, "GESTOR");
  const before = await snapshot(target.actor.companyId);
  // As ações recebem o que o navegador mandar: o TypeScript não confere nada em execução.
  const every = { not: "" } as unknown as string;
  const { actor } = target;
  const attacks: [string, () => Promise<unknown>][] = [
    ["lembretes", () => deleteReminder(actor, every)],
    ["concluir", () => setReminderDone(actor, every, true)],
    ["propostas", () => deleteQuote(actor, every)],
    ["convites", () => revokeInvite(actor, every)],
    ["equipe", () => removeMember(actor, every)],
    ["contrato", () => addNote(actor, every, "nota")],
    ["lembrar", () => addReminder(actor, every, reminder)],
    ["responsável", () => addReminder(actor, target.contract, { ...reminder, assigneeId: every })],
  ];
  for (const [name, attack] of attacks) await expect.soft(attack(), name).rejects.toMatchObject({ name: "AppError" });
  expect(await snapshot(actor.companyId)).toBe(before);
});

test("o leitor não altera nada, nem vê propostas ou convites", async () => {
  const target = await victim();
  const user = await joinCompany(target.actor, "LEITOR");
  const reader: Actor = { ...target.actor, userId: user.id, role: "LEITOR" };
  const before = await snapshot(target.actor.companyId);
  const attacks = [
    () => addContract(reader),
    () => updateContract(reader, target.contract, 1, contractInput()),
    () => decideContract(reader, target.contract, { action: "ENCERRAR", version: 1 }),
    () => addNote(reader, target.contract, "x"),
    () => deleteQuote(reader, target.quote),
    () => deleteReminder(reader, target.reminder),
    () => listQuotes(reader, target.contract),
    () => listPendingInvites(reader),
    () => createInvite(reader, "GESTOR"),
  ];
  for (const attack of attacks) await expect(attack()).rejects.toMatchObject({ code: "FORBIDDEN" });
  expect(await snapshot(target.actor.companyId)).toBe(before);
  expect(JSON.stringify(await getContract(reader, target.contract))).not.toMatch(/320000|3200/);
});

test("textos de ataque são guardados como texto", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const nasty = ["'; DROP TABLE contract; --", "<script>alert(1)</script>", "%_\\", "a\0b", "${7*7}{{7*7}}"];
  for (const title of nasty) {
    const { id } = await addContract(actor, { title });
    expect((await prisma.contract.findUniqueOrThrow({ where: { id } })).title).toBe(title.replace("\0", ""));
  }
  for (const documentUrl of ["javascript:alert(1)", "data:text/html,x", " JaVaScRiPt:alert(1)", "//golpe.test"])
    await expect(addContract(actor, { documentUrl })).rejects.toMatchObject({ code: "INVALID" });
});

test("o limite por minuto conta certo mesmo com pedidos simultâneos", async () => {
  const results = await Promise.allSettled(Array.from({ length: 12 }, () => limitPerMinute("teste", 5)));
  expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(5);
  await limitPerMinute("outra pessoa", 5);
  await prisma.rateLimit.update({ where: { key: "teste" }, data: { lastRequest: BigInt(Date.now() - 61_000) } });
  await limitPerMinute("teste", 5);
});

test("na demonstração, um visitante não fecha a porta para os outros nem lota os contratos", async () => {
  const enter = (visitor: string) => enterDemo("ADMIN", new Date(), visitor);
  await enter("1.1.1.1");
  await prisma.rateLimit.update({ where: { key: "demo:1.1.1.1" }, data: { count: 10 } });
  await expect(enter("1.1.1.1")).rejects.toMatchObject({ code: "INVALID" });
  await enter("2.2.2.2");

  const actor: Actor = { userId: demoPeople.ADMIN.id, companyId: DEMO_COMPANY_ID, role: "ADMIN" };
  const model = await prisma.contract.findFirstOrThrow({ where: { companyId: DEMO_COMPANY_ID } });
  const existing = await prisma.contract.count();
  await prisma.contract.createMany({
    data: Array.from({ length: 100 - existing }, (_, i) => ({ ...model, id: `x${i}`, requestId: `x${i}` })),
  });
  await expect(addContract(actor)).rejects.toThrow("até 100 contratos");
});

test("muitos endereços tentando a mesma conta são barrados, e as outras contas seguem livres", async () => {
  const signIn = async (email: string, i: number) =>
    (
      await handleAuth(
        new Request("http://localhost:3100/api/auth/sign-in/email", {
          method: "POST",
          headers: { "content-type": "application/json", origin: "http://localhost:3100", "x-forwarded-for": `10.0.0.${i}` },
          body: JSON.stringify({ email, password: "errada-12345" }),
        }),
      )
    ).status;
  const statuses = await Promise.all(Array.from({ length: 24 }, (_, i) => signIn(i % 2 ? "Alvo@exemplo.test" : "alvo@exemplo.test", i)));
  expect(statuses.filter((status) => status === 429)).toHaveLength(4);
  expect(await signIn("outra@exemplo.test", 99)).toBe(401);
});
