import { expect, test } from "vitest";
import { accumulate, adjusted, compareCosts, formatPercent, parsePercent } from "../../src/domain/adjustment";
import { readIbge, readIpea } from "../../src/domain/index-sources";
import { noticeLetter } from "../../src/domain/letter";

test("percentual digitado vira centésimos", () => {
  expect(["5", "4,82", "4.8", "10%", " 0,5 "].map(parsePercent)).toEqual([500, 482, 480, 1000, 50]);
  expect(["", "0", "-2", "abc", "100,01", "1,234"].map(parsePercent)).toEqual([null, null, null, null, null, null]);
  expect(formatPercent(482)).toBe("4,82%");
  expect(formatPercent(-50)).toBe("-0,5%");
});

test("aplica e acumula o reajuste sem perder centavos", () => {
  expect(adjusted(320_000, 482)).toBe(335_424);
  expect(adjusted(100_000, -150)).toBe(98_500);
  // 1% ao mês por 12 meses são 12,68%, não 12%.
  expect(accumulate(Array(12).fill(100))).toBe(1268);
});

test("compara tudo pelo custo de um ano, do menor para o maior", () => {
  const rows = compareCosts({ amountCents: 100_00, billing: "MENSAL" }, [
    { id: "a", amountCents: 1_140_00, billing: "ANUAL" as const },
    { id: "b", amountCents: 110_00, billing: "MENSAL" as const },
  ]);
  expect(rows).toEqual([
    { id: "a", yearCents: 1_140_00, savedCents: 60_00 },
    { id: null, yearCents: 1_200_00, savedCents: 0 },
    { id: "b", yearCents: 1_320_00, savedCents: -120_00 },
  ]);
  expect(compareCosts(null, [{ id: "a", amountCents: 1, billing: "ANUAL" }])).toEqual([{ id: "a", yearCents: 1, savedCents: null }]);
});

test("lê o acumulado do IBGE e recusa resposta estranha", () => {
  const body = (serie: object) => [{ resultados: [{ series: [{ serie }] }] }];
  expect(readIbge(body({ "202610": "4.63", "202611": "4.82" }))).toEqual({ month: "2026-11", percent: 482 });
  expect(readIbge(body({ "202611": "..." }))).toBeNull();
  expect(readIbge({ erro: true })).toBeNull();
});

test("acumula 12 meses seguidos do Ipea", () => {
  const value = (month: string, VALVALOR: number | null) => ({ VALDATA: `${month}-01T00:00:00-03:00`, VALVALOR });
  const year = Array.from({ length: 12 }, (_, i) => value(`2026-${String(i + 1).padStart(2, "0")}`, 1));
  expect(readIpea({ value: [value("2025-12", 9), ...year] })).toEqual({ month: "2026-12", percent: 1268 });
  expect(readIpea({ value: year.slice(1) })).toBeNull();
  expect(readIpea({ value: [value("2025-11", 1), ...year.slice(1)] })).toBeNull();
});

const letter = {
  company: "Padaria Sol", supplier: "Imobiliária São Bento", title: "Aluguel da loja",
  startsOn: "2026-01-01", endsOn: "2026-12-31", decideBy: "2026-11-01", noticeDays: 60, today: "2026-10-20",
};

test("carta de não renovação cita o aviso só quando ele foi respeitado", () => {
  const text = noticeLetter({ ...letter, kind: "ENCERRAR" });
  expect(text).toContain("20 de outubro de 2026");
  expect(text).toContain("não renovará");
  expect(text).toContain("31/12/2026");
  expect(text).toContain("60 dias");
  expect(noticeLetter({ ...letter, today: "2026-11-02", kind: "ENCERRAR" })).not.toContain("60 dias");
  expect(noticeLetter({ ...letter, noticeDays: 0, kind: "ENCERRAR" })).not.toContain("0 dias");
});

test("carta de renegociação usa o índice combinado", () => {
  expect(noticeLetter({ ...letter, kind: "RENEGOCIAR", rule: "IPCA, hoje em 4,82% em 12 meses" })).toContain("IPCA, hoje em 4,82%");
  expect(noticeLetter({ ...letter, kind: "RENEGOCIAR" })).toContain("condições de renovação");
});
