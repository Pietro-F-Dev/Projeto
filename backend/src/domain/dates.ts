const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });
const dayNumber = (date: Date) => Date.parse(day.format(date)) / 86_400_000;

/** Quantas viradas de dia houve em São Paulo. Aberta ontem à noite conta 1, mesmo sem 24 horas. */
export function calendarDaysBetween(from: Date, to: Date): number {
  return Math.max(0, dayNumber(to) - dayNumber(from));
}

/**
 * Datas de contrato são dias do calendário, sem hora nem fuso: "2026-12-31".
 * Guardadas assim, comparar com < e > já funciona.
 */
export type PlainDate = string;

const toUtc = (date: PlainDate) => new Date(`${date}T00:00:00Z`);
const fromUtc = (date: Date): PlainDate => date.toISOString().slice(0, 10);

export const todayInSaoPaulo = (now = new Date()): PlainDate => day.format(now);

/** Devolve null se a data não existe, como 29/02 em ano comum. */
export function parsePlainDate(input: string): PlainDate | null {
  if (!/^(19[5-9]|20\d|21\d)\d-\d{2}-\d{2}$/.test(input)) return null;
  const date = toUtc(input);
  return !Number.isNaN(date.getTime()) && fromUtc(date) === input ? input : null;
}

export function addDays(date: PlainDate, days: number): PlainDate {
  const result = toUtc(date);
  result.setUTCDate(result.getUTCDate() + days);
  return fromUtc(result);
}

export const daysBetween = (from: PlainDate, to: PlainDate): number =>
  (toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000;

/** 31/01 mais um mês é 28/02, não 03/03. */
export function addMonths(date: PlainDate, months: number): PlainDate {
  const result = toUtc(date);
  const dayOfMonth = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate();
  result.setUTCDate(Math.min(dayOfMonth, lastDay));
  return fromUtc(result);
}

/** Fim do período seguinte, com a mesma duração: um ano vira mais um ano. */
export function nextPeriodEnd(startsOn: PlainDate, endsOn: PlainDate): PlainDate {
  // Um ano escrito como 01/01 a 01/01.
  const years = Number(endsOn.slice(0, 4)) - Number(startsOn.slice(0, 4));
  if (years > 0 && startsOn.slice(5) === endsOn.slice(5)) return addMonths(endsOn, years * 12);

  const nextStart = addDays(endsOn, 1);
  const months =
    (Number(nextStart.slice(0, 4)) - Number(startsOn.slice(0, 4))) * 12 +
    Number(nextStart.slice(5, 7)) -
    Number(startsOn.slice(5, 7));
  if (months > 0 && addMonths(startsOn, months) === nextStart) return addDays(addMonths(nextStart, months), -1);
  return addDays(endsOn, daysBetween(startsOn, nextStart));
}

export const formatPlainDate = (date: PlainDate): string => date.split("-").reverse().join("/");
