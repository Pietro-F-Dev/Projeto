import { addDays, type PlainDate } from "./dates";

export const categories = [
  "IMOVEL",
  "INTERNET_TELEFONE",
  "SISTEMAS",
  "SEGUROS",
  "SERVICOS",
  "EQUIPAMENTOS",
  "OUTROS",
] as const;
export type Category = (typeof categories)[number];

export const billings = ["MENSAL", "ANUAL"] as const;
export type Billing = (typeof billings)[number];

/** O que a empresa decidiu para o período atual. Renovar abre um período novo e volta a NENHUMA. */
export type ContractDecision = "NENHUMA" | "RENEGOCIAR" | "ENCERRAR";

export const situations = ["DECIDIR", "PRAZO_PERDIDO", "VENCIDO", "EM_DIA", "ENCERRANDO", "ENCERRADO"] as const;
export type Situation = (typeof situations)[number];

export const decisionActions = ["RENOVAR", "RENEGOCIAR", "ENCERRAR", "REABRIR", "DESFAZER_RENOVACAO"] as const;
export type DecisionAction = (typeof decisionActions)[number];

/** Quantos dias antes da data limite o contrato entra na lista de decisões. */
export const SOON_DAYS = 30;

/** Último dia para avisar o fornecedor. É esta data que importa, não a do vencimento. */
export const decideBy = (endsOn: PlainDate, noticeDays: number): PlainDate => addDays(endsOn, -noticeDays);

/** Calculada a cada leitura: ninguém precisa atualizar, e ela não fica velha. */
export function getSituation(
  contract: { decision: ContractDecision; endsOn: PlainDate; decideBy: PlainDate },
  today: PlainDate,
): Situation {
  if (contract.decision === "ENCERRAR") return contract.endsOn < today ? "ENCERRADO" : "ENCERRANDO";
  if (contract.endsOn < today) return "VENCIDO";
  if (contract.decideBy < today) return "PRAZO_PERDIDO";
  return contract.decideBy <= addDays(today, SOON_DAYS) ? "DECIDIR" : "EM_DIA";
}

/** `renewedAhead`: o contrato já foi renovado, mas o período novo ainda não começou. */
export function availableDecisions(
  situation: Situation,
  decision: ContractDecision,
  renewedAhead = false,
): DecisionAction[] {
  if (situation === "ENCERRADO" || situation === "ENCERRANDO") return ["REABRIR"];
  const actions: DecisionAction[] =
    decision === "RENEGOCIAR" ? ["RENOVAR", "ENCERRAR"] : ["RENOVAR", "RENEGOCIAR", "ENCERRAR"];
  return renewedAhead ? [...actions, "DESFAZER_RENOVACAO"] : actions;
}

export const monthlyCents = (cents: number, billing: Billing): number =>
  billing === "ANUAL" ? Math.round(cents / 12) : cents;
