import "server-only";
import type { Month } from "../domain/costs";
import { addMonths, todayInSaoPaulo, type PlainDate } from "../domain/dates";
import type { Actor } from "../domain/permissions";
import { rowFields, toRow, type ContractRow } from "./contract-search";
import { toDate, toPlain } from "./contracts";
import { prisma } from "./db";
import { reminderFields, toReminder, type ReminderRow } from "./reminders";

type ContractDate = { date: PlainDate; kind: "DECIDIR" | "FIM"; contract: ContractRow };
type ReminderDate = { date: PlainDate; kind: "LEMBRETE"; reminder: ReminderRow };
export type AgendaEvent = ContractDate | ReminderDate;

/** Datas limite, fins de contrato e lembretes abertos do mês. Quem já decidiu encerrar não tem mais data limite. */
export async function getMonthAgenda(actor: Actor, month: Month, now = new Date()) {
  const { companyId } = actor;
  const today = todayInSaoPaulo(now);
  const first = `${month}-01`;
  const next = addMonths(first, 1);
  const within = { gte: toDate(first), lt: toDate(next) };
  const later = { gte: toDate(next) };
  const open = { not: "ENCERRAR" } as const;

  const [found, reminders, nextLimit, nextEnd, nextReminder] = await Promise.all([
    prisma.contract.findMany({
      where: { companyId, OR: [{ decideBy: within, decision: open }, { endsOn: within }] },
      select: rowFields,
      orderBy: [{ title: "asc" }, { id: "asc" }],
    }),
    prisma.reminder.findMany({
      where: { companyId, doneAt: null, date: within },
      select: reminderFields,
      orderBy: { createdAt: "asc" },
    }),
    prisma.contract.findFirst({ where: { companyId, decision: open, decideBy: later }, select: { decideBy: true }, orderBy: { decideBy: "asc" } }),
    prisma.contract.findFirst({ where: { companyId, endsOn: later }, select: { endsOn: true }, orderBy: { endsOn: "asc" } }),
    prisma.reminder.findFirst({ where: { companyId, doneAt: null, date: later }, select: { date: true }, orderBy: { date: "asc" } }),
  ]);

  const contractDates = found
    .flatMap((record): ContractDate[] => {
      const contract = toRow(record, today);
      const decides = contract.decision !== "ENCERRAR";
      return [
        ...(decides ? [{ date: contract.decideBy, kind: "DECIDIR" as const, contract }] : []),
        ...(decides && contract.decideBy === contract.endsOn ? [] : [{ date: contract.endsOn, kind: "FIM" as const, contract }]),
      ];
    })
    .filter(({ date }) => date >= first && date < next);
  const reminderDates = reminders.map((record): ReminderDate => {
    const reminder = toReminder(record, actor, today);
    return { date: reminder.date, kind: "LEMBRETE", reminder };
  });
  const events: AgendaEvent[] = [...contractDates, ...reminderDates].sort((a, b) => a.date.localeCompare(b.date) || a.kind.localeCompare(b.kind));

  const upcoming = [nextLimit?.decideBy, nextEnd?.endsOn, nextReminder?.date].flatMap((date) => (date ? [toPlain(date)] : [])).sort();
  return { today, events, /** Primeira data depois deste mês. */ nextDate: upcoming[0] ?? null };
}
