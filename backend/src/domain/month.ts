import type { Month } from "./costs";
import { addDays, addMonths, daysBetween, parsePlainDate, type PlainDate } from "./dates";

/** Mês vindo do endereço da página, ou null se não existe. */
export const parseMonth = (input: unknown): Month | null =>
  typeof input === "string" && parsePlainDate(`${input}-01`) ? input : null;

/** Semanas de domingo a sábado. Os dias de outros meses ficam vazios. */
export function monthWeeks(month: Month): (PlainDate | null)[][] {
  const first = `${month}-01`;
  const before = new Date(`${first}T00:00:00Z`).getUTCDay();
  const length = daysBetween(first, addMonths(first, 1));
  return Array.from({ length: Math.ceil((before + length) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      const index = week * 7 + weekday - before;
      return index >= 0 && index < length ? addDays(first, index) : null;
    }),
  );
}
