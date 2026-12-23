const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });
const dayNumber = (date: Date) => Date.parse(day.format(date)) / 86_400_000;

/** Quantas viradas de dia houve em São Paulo. Aberta ontem à noite conta 1, mesmo sem 24 horas. */
export function calendarDaysBetween(from: Date, to: Date): number {
  return Math.max(0, dayNumber(to) - dayNumber(from));
}
