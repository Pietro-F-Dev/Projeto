import "server-only";
import { addDays, daysBetween, parsePlainDate, todayInSaoPaulo, type PlainDate } from "../domain/dates";
import { AppError } from "../domain/errors";
import { can, type Actor } from "../domain/permissions";
import type { Prisma } from "../generated/prisma/client";
import { assertCan } from "./actor";
import { assertMember, toDate, toPlain } from "./contracts";
import { prisma } from "./db";
import { requiredText, requireId } from "./validation";

const DAYS_AHEAD = 7;
const PANEL_LIMIT = 5;
const DONE_LIMIT = 5;
const MAX_OPEN = 50;

export type ReminderInput = {
  text: string;
  date: string;
  /** Vazio: vale para toda a equipe. */
  assigneeId?: string | null;
};

export const reminderFields = {
  id: true,
  text: true,
  date: true,
  doneAt: true,
  assignee: { select: { id: true, name: true } },
  contract: { select: { id: true, title: true } },
} satisfies Prisma.ReminderSelect;

export function toReminder(
  { doneAt, assignee, contract, ...rest }: Prisma.ReminderGetPayload<{ select: typeof reminderFields }>,
  actor: Actor,
  today: PlainDate,
) {
  const date = toPlain(rest.date);
  const mine = assignee?.id === actor.userId;
  return {
    ...rest,
    date,
    /** Negativo quando já passou. */
    daysLeft: daysBetween(today, date),
    done: doneAt !== null,
    assigneeName: assignee?.name ?? null,
    contractId: contract.id,
    contractTitle: contract.title,
    mine,
    canComplete: mine || can(actor.role, "contract.manage"),
  };
}

export type ReminderRow = ReturnType<typeof toReminder>;

const notFound = () => new AppError("NOT_FOUND", "Este lembrete não foi encontrado.");

export async function addReminder(
  actor: Actor,
  contractId: string,
  input: ReminderInput,
  now = new Date(),
): Promise<{ id: string }> {
  assertCan(actor, "contract.manage");
  requireId(contractId);
  const { companyId, userId } = actor;
  const text = requiredText(input.text, 200, "Escreva o que lembrar, com até 200 caracteres.");
  const date = parsePlainDate(String(input.date ?? ""));
  if (!date) throw new AppError("INVALID", "Informe o dia do lembrete.");
  if (date < todayInSaoPaulo(now)) throw new AppError("INVALID", "Escolha hoje ou um dia que ainda vai chegar.");
  const assigneeId = input.assigneeId ? requireId(input.assigneeId) : null;
  return prisma.$transaction(async (tx) => {
    if (!(await tx.contract.findFirst({ where: { id: contractId, companyId }, select: { id: true } })))
      throw new AppError("NOT_FOUND", "Este contrato não foi encontrado.");
    await assertMember(tx, companyId, assigneeId);
    if ((await tx.reminder.count({ where: { contractId, doneAt: null } })) >= MAX_OPEN)
      throw new AppError("INVALID", `Cada contrato aceita até ${MAX_OPEN} lembretes abertos. Conclua um para criar outro.`);
    return tx.reminder.create({
      data: { companyId, contractId, text, date: toDate(date), assigneeId, createdById: userId },
      select: { id: true },
    });
  });
}

/** Quem cuida dos contratos conclui qualquer um. O leitor, só os que são dele. */
export async function setReminderDone(actor: Actor, id: string, done: boolean): Promise<void> {
  requireId(id);
  const { companyId, userId } = actor;
  const where = { id, companyId, ...(!can(actor.role, "contract.manage") && { assigneeId: userId }) };
  // Dois cliques quase juntos: vale o primeiro, e o segundo não muda quem concluiu.
  const { count } = await prisma.reminder.updateMany({
    where: { ...where, doneAt: done ? null : { not: null } },
    data: done ? { doneAt: new Date(), doneById: userId } : { doneAt: null, doneById: null },
  });
  if (count === 0 && (await prisma.reminder.count({ where })) === 0) throw notFound();
}

export async function deleteReminder(actor: Actor, id: string): Promise<void> {
  requireId(id);
  assertCan(actor, "contract.manage");
  const { count } = await prisma.reminder.deleteMany({ where: { id, companyId: actor.companyId } });
  if (count === 0) throw notFound();
}

/** Os abertos, por data, e depois os últimos concluídos. */
export async function listContractReminders(actor: Actor, contractId: string, now = new Date()): Promise<ReminderRow[]> {
  const where = { contractId, companyId: actor.companyId };
  const [open, done] = await Promise.all([
    prisma.reminder.findMany({ where: { ...where, doneAt: null }, select: reminderFields, orderBy: [{ date: "asc" }, { createdAt: "asc" }] }),
    prisma.reminder.findMany({ where: { ...where, doneAt: { not: null } }, select: reminderFields, orderBy: { doneAt: "desc" }, take: DONE_LIMIT }),
  ]);
  const today = todayInSaoPaulo(now);
  return [...open, ...done].map((reminder) => toReminder(reminder, actor, today));
}

/** O que a pessoa precisa fazer: atrasados e os próximos 7 dias. */
export async function listMyReminders(actor: Actor, now = new Date()) {
  const today = todayInSaoPaulo(now);
  const where: Prisma.ReminderWhereInput = {
    companyId: actor.companyId,
    doneAt: null,
    date: { lte: toDate(addDays(today, DAYS_AHEAD)) },
    OR: [{ assigneeId: actor.userId }, ...(can(actor.role, "contract.manage") ? [{ assigneeId: null }] : [])],
  };
  const [total, reminders] = await Promise.all([
    prisma.reminder.count({ where }),
    prisma.reminder.findMany({ where, select: reminderFields, orderBy: [{ date: "asc" }, { createdAt: "asc" }], take: PANEL_LIMIT }),
  ]);
  return { total, reminders: reminders.map((reminder) => toReminder(reminder, actor, today)) };
}
