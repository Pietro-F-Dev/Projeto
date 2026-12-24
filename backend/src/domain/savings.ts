import { monthlyCents, type ContractDecision } from "./contract";
import type { CostPeriod } from "./costs";
import { addDays, addMonths } from "./dates";

export type SavingKind = "NEGOCIACAO" | "ENCERRAMENTO";
export type Saving = CostPeriod & { kind: SavingKind; amountCents: number };
export type PricedPeriod = CostPeriod & {
  /** Quanto o fornecedor pediu na renovação, na mesma cobrança do período. */
  proposedCents: number | null;
};

/**
 * Economia de um contrato, só com o que dá para provar:
 * - na renovação, o valor pedido (ou o do período anterior) menos o combinado;
 * - no encerramento, 12 meses do valor, se o contrato renovaria sozinho.
 */
export function savingsOf(contract: {
  decision: ContractDecision;
  autoRenews: boolean;
  /** Do mais antigo ao atual. */
  periods: PricedPeriod[];
}): Saving[] {
  const { decision, autoRenews, periods } = contract;
  const savings = periods.slice(1).flatMap((period, i): Saving[] => {
    const { startsOn, endsOn, amountCents, proposedCents } = period;
    const previous = periods[i];
    const sameBilling = proposedCents !== null || previous.billing === period.billing;
    const reference = proposedCents ?? previous.amountCents;
    if (!reference || !amountCents) return [];
    const saved = sameBilling
      ? reference - amountCents
      : monthlyCents(reference, previous.billing) - monthlyCents(amountCents, period.billing);
    if (saved <= 0) return [];
    return [{ kind: "NEGOCIACAO", startsOn, endsOn, billing: sameBilling ? period.billing : "MENSAL", amountCents: saved }];
  });

  const last = periods.at(-1);
  if (decision === "ENCERRAR" && autoRenews && last?.amountCents) {
    const startsOn = addDays(last.endsOn, 1);
    savings.push({
      kind: "ENCERRAMENTO",
      startsOn,
      endsOn: addDays(addMonths(startsOn, 12), -1),
      billing: last.billing,
      amountCents: last.amountCents,
    });
  }
  return savings;
}
