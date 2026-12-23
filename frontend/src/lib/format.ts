import { formatMoney } from "@vigente/backend/domain/money";

const compact = new Intl.NumberFormat("pt-BR", { notation: "compact", maximumFractionDigits: 1 });
const rounded = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

/** Para eixos: "R$ 40 mil". */
export const axisMoney = (cents: number) => `R$ ${compact.format(cents / 100)}`;
/** Para resumos, sem centavos. O valor exato fica nas tabelas. */
export const roundMoney = (cents: number) => rounded.format(cents / 100);
export const money = formatMoney;

export const contracts = (count: number) => (count === 1 ? "1 contrato" : `${count} contratos`);

/** Variação com sinal: "+7,1%". */
export const signedPercent = (percent: number) =>
  `${percent > 0 ? "+" : ""}${percent.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%`;
