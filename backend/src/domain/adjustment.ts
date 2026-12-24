import type { Billing } from "./contract";
import type { Month } from "./costs";

/** Como o contrato manda corrigir o valor. FIXO usa o percentual escrito no contrato. */
export const adjustRules = ["IPCA", "INPC", "IGPM", "FIXO"] as const;
export type AdjustRule = (typeof adjustRules)[number];
export type PriceIndex = Exclude<AdjustRule, "FIXO">;

/** Percentuais são inteiros, em centésimos: 4,82% é 482. */
export type IndexRate = { month: Month; percent: number };

export const adjustLabels: Record<AdjustRule, string> = {
  IPCA: "IPCA",
  INPC: "INPC",
  IGPM: "IGP-M",
  FIXO: "Percentual fixo",
};

export function parsePercent(input: string): number | null {
  const match = /^(\d{1,3})(?:[.,](\d{1,2}))?\s*%?$/.exec(input.trim());
  if (!match) return null;
  const percent = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return percent > 0 && percent <= 10_000 ? percent : null;
}

export const formatPercent = (percent: number): string =>
  `${(percent / 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;

export const adjusted = (cents: number, percent: number): number => Math.round((cents * (10_000 + percent)) / 10_000);

/** Um mês corrige o outro: por isso multiplica, em vez de somar. */
export const accumulate = (months: number[]): number =>
  Math.round((months.reduce((factor, percent) => factor * (1 + percent / 10_000), 1) - 1) * 10_000);

type Price = { amountCents: number; billing: Billing };
export const yearCents = ({ amountCents, billing }: Price): number => (billing === "MENSAL" ? amountCents * 12 : amountCents);

/** Ordena do menor ao maior custo de um ano. `id: null` é o contrato de hoje, a referência da economia. */
export function compareCosts(reference: Price | null, options: (Price & { id: string })[]) {
  const base = reference && yearCents(reference);
  const rows = options.map((option): { id: string | null; yearCents: number; savedCents: number | null } => {
    const cost = yearCents(option);
    return { id: option.id, yearCents: cost, savedCents: base === null ? null : base - cost };
  });
  if (base !== null) rows.push({ id: null, yearCents: base, savedCents: 0 });
  return rows.sort((a, b) => a.yearCents - b.yearCents);
}
