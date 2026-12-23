import type { Billing } from "./contract";
import { addDays, addMonths, daysBetween, type PlainDate } from "./dates";

/** Mês no formato "2026-12". */
export type Month = string;

export type CostPeriod = {
  startsOn: PlainDate;
  endsOn: PlainDate;
  amountCents: number | null;
  billing: Billing;
};

export const monthOf = (date: PlainDate): Month => date.slice(0, 7);

export const monthsFrom = (first: Month, count: number): Month[] =>
  Array.from({ length: count }, (_, i) => monthOf(addMonths(`${first}-01`, i)));

/**
 * Custo de um contrato num mês, proporcional aos dias em vigor. Assim, uma renovação
 * no meio do mês não conta duas vezes. Arredonda aqui, para toda soma bater com as partes.
 */
export function costInMonth(periods: CostPeriod[], month: Month): number {
  const first = `${month}-01`;
  const next = addMonths(first, 1);
  const last = addDays(next, -1);
  const total = periods.reduce((sum, { startsOn, endsOn, amountCents, billing }) => {
    const from = startsOn > first ? startsOn : first;
    const to = endsOn < last ? endsOn : last;
    if (from > to || !amountCents) return sum;
    const perMonth = billing === "ANUAL" ? amountCents / 12 : amountCents;
    return sum + (perMonth * (daysBetween(from, to) + 1)) / daysBetween(first, next);
  }, 0);
  return Math.round(total);
}
