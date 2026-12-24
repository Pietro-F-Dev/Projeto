import { adjustLabels, formatPercent, type AdjustRule } from "@vigente/backend/domain/adjustment";

type Rule = { adjustBy: AdjustRule | null; adjustPercent: number | null };

/** A regra do contrato, sem o índice do momento. */
export function ruleText({ adjustBy, adjustPercent }: Rule): string {
  if (!adjustBy) return "Não informado";
  return adjustBy === "FIXO" ? `${formatPercent(adjustPercent ?? 0)} fixo` : `Pelo ${adjustLabels[adjustBy]}`;
}
