const MAX_CENTS = 999_999_999;

/** "1.250,50" vira 125050. Centavos inteiros evitam erros de arredondamento. */
export function parseMoney(input: string): number | null {
  const text = input.replace(/R\$|\s/g, "");
  let normal: string;
  if (/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(text)) normal = text.replaceAll(".", "").replace(",", ".");
  else if (/^\d+\.\d{1,2}$/.test(text)) normal = text;
  else return null;
  const [whole, fraction = ""] = normal.split(".");
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return cents <= MAX_CENTS ? cents : null;
}

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const formatMoney = (cents: number): string => brl.format(cents / 100);

/** Para preencher o campo de edição: 125050 vira "1250,50". */
export const moneyInput = (cents: number): string => (cents / 100).toFixed(2).replace(".", ",");
