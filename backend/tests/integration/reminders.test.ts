import { beforeEach, expect, test } from "vitest";
import type { Actor } from "../../src/domain/permissions";
import { getMonthAgenda } from "../../src/server/agenda";
import { createCalendarLink, getCalendarFeed } from "../../src/server/calendar";
import { prisma } from "../../src/server/db";
import { addReminder, deleteReminder, listContractReminders, listMyReminders, setReminderDone } from "../../src/server/reminders";
import { removeMember } from "../../src/server/team";
import { addContract, createCompanyWith, joinCompany, resetDb } from "./helpers";

beforeEach(resetDb);
const now = new Date("2027-06-10T15:00:00Z");
const input = { text: "Ligar para a imobiliária", date: "2027-06-12", assigneeId: null as string | null };

async function team() {
  const { actor: admin } = await createCompanyWith("ADMIN");
  const as = async (role: "GESTOR" | "LEITOR"): Promise<Actor> => ({ ...admin, userId: (await joinCompany(admin, role)).id, role });
  return { admin, manager: await as("GESTOR"), reader: await as("LEITOR"), contract: await addContract(admin) };
}

test("lembrete fica no contrato e pode ser concluído e reaberto", async () => {
  const { admin, manager, contract } = await team();
  const { id } = await addReminder(manager, contract.id, { ...input, assigneeId: admin.userId }, now);
  const [open] = await listContractReminders(admin, contract.id, now);
  expect(open).toMatchObject({ id, text: input.text, date: "2027-06-12", daysLeft: 2, done: false, mine: true, contractTitle: "Aluguel da loja" });

  await setReminderDone(admin, id, true);
  await setReminderDone(manager, id, true); // repetir não troca quem concluiu
  expect((await prisma.reminder.findUniqueOrThrow({ where: { id } })).doneById).toBe(admin.userId);
  expect((await listContractReminders(admin, contract.id, now))[0].done).toBe(true);
  await setReminderDone(manager, id, false);
  expect((await listContractReminders(admin, contract.id, now))[0].done).toBe(false);
  await deleteReminder(manager, id);
  expect(await listContractReminders(admin, contract.id, now)).toEqual([]);
});

test("leitor só conclui o que é dele, e não cria nem exclui", async () => {
  const { admin, reader, contract } = await team();
  await expect(addReminder(reader, contract.id, input, now)).rejects.toMatchObject({ code: "FORBIDDEN" });
  const mine = await addReminder(admin, contract.id, { ...input, assigneeId: reader.userId }, now);
  const other = await addReminder(admin, contract.id, input, now);
  await expect(deleteReminder(reader, mine.id)).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(setReminderDone(reader, other.id, true)).rejects.toMatchObject({ code: "NOT_FOUND" });
  await setReminderDone(reader, mine.id, true);
  const rows = await listContractReminders(reader, contract.id, now);
  expect(rows.map(({ id, done, canComplete }) => [id, done, canComplete])).toEqual([[other.id, false, false], [mine.id, true, true]]);
});

test("outra empresa não vê nem altera", async () => {
  const { admin, contract } = await team();
  const { actor: stranger } = await createCompanyWith("ADMIN");
  const { id } = await addReminder(admin, contract.id, input, now);
  await expect(addReminder(stranger, contract.id, input, now)).rejects.toMatchObject({ code: "NOT_FOUND" });
  await expect(addReminder(admin, contract.id, { ...input, assigneeId: stranger.userId }, now)).rejects.toMatchObject({ code: "INVALID" });
  await expect(setReminderDone(stranger, id, true)).rejects.toMatchObject({ code: "NOT_FOUND" });
  await expect(deleteReminder(stranger, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  expect(await listContractReminders(stranger, contract.id, now)).toEqual([]);
  expect((await getMonthAgenda(stranger, "2027-06", now)).events).toEqual([]);
});

test("confere o texto e o dia", async () => {
  const { admin, contract } = await team();
  for (const wrong of [{ text: "  " }, { text: "a".repeat(201) }, { date: "2027-02-30" }, { date: "" }, { date: "2027-06-09" }])
    await expect(addReminder(admin, contract.id, { ...input, ...wrong }, now), JSON.stringify(wrong)).rejects.toMatchObject({ code: "INVALID" });
  await addReminder(admin, contract.id, { ...input, date: "2027-06-10" }, now);
});

test("no painel, cada pessoa vê os seus, do atrasado até os próximos 7 dias", async () => {
  const { admin, manager, reader, contract } = await team();
  const add = (text: string, date: string, assigneeId: string | null) =>
    addReminder(admin, contract.id, { text, date, assigneeId }, new Date("2027-06-01T15:00:00Z"));
  await add("semana que vem", "2027-06-17", manager.userId);
  await add("longe", "2027-06-18", manager.userId);
  await add("atrasado", "2027-06-05", manager.userId);
  await add("de todos", "2027-06-11", null);
  await add("do leitor", "2027-06-11", reader.userId);
  const done = await add("feito", "2027-06-11", manager.userId);
  await setReminderDone(manager, done.id, true);
  const texts = async (actor: Actor) => (await listMyReminders(actor, now)).reminders.map(({ text }) => text);
  expect(await texts(manager)).toEqual(["atrasado", "de todos", "semana que vem"]);
  expect(await texts(reader)).toEqual(["do leitor"]);
  expect(await listMyReminders(manager, now)).toMatchObject({ total: 3 });
});

test("a agenda mostra os abertos do mês e aponta o próximo", async () => {
  const { reader, admin, contract } = await team();
  const { id } = await addReminder(admin, contract.id, input, now);
  expect((await getMonthAgenda(reader, "2027-05", now)).nextDate).toBe("2027-06-12");
  expect((await getMonthAgenda(reader, "2027-06", now)).events).toMatchObject([{ kind: "LEMBRETE", date: "2027-06-12", reminder: { id } }]);
  await setReminderDone(admin, id, true);
  expect((await getMonthAgenda(reader, "2027-06", now)).events).toEqual([]);
});

test("a agenda externa leva só os lembretes da própria pessoa", async () => {
  const { admin, manager, contract } = await team();
  await addReminder(admin, contract.id, { ...input, assigneeId: manager.userId }, now);
  await addReminder(admin, contract.id, { ...input, text: "Coisa do admin", assigneeId: admin.userId }, now);
  const done = await addReminder(admin, contract.id, { ...input, text: "Já feito", assigneeId: manager.userId }, now);
  await setReminderDone(manager, done.id, true);
  const { token } = await createCalendarLink(manager);
  const feed = (await getCalendarFeed(token, "https://exemplo.test", now))!.replaceAll("\r\n ", "");
  expect(feed).toContain("SUMMARY:Lembrete: Ligar para a imobiliária");
  expect(feed).toContain("DTSTART;VALUE=DATE:20270612");
  expect(feed).not.toMatch(/Coisa do admin|Já feito/);
});

test("quem sai da equipe deixa os lembretes abertos para todos", async () => {
  const { admin, manager, contract } = await team();
  await addReminder(admin, contract.id, { ...input, assigneeId: manager.userId }, now);
  await removeMember(admin, manager.userId);
  expect((await listMyReminders(admin, now)).reminders).toMatchObject([{ text: input.text, assigneeName: null }]);
});
