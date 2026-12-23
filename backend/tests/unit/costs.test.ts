import { expect, test } from "vitest";
import { costInMonth, monthsFrom } from "../../src/domain/costs";
import { toCsv } from "../../src/domain/csv";

const period = (startsOn: string, endsOn: string, amountCents: number | null, billing: "MENSAL" | "ANUAL" = "MENSAL") =>
  ({ startsOn, endsOn, amountCents, billing });

test("mês cheio custa o valor inteiro, e o anual custa um doze avos", () => {
  expect(costInMonth([period("2026-01-01", "2026-12-31", 30000)], "2026-02")).toBe(30000);
  expect(costInMonth([period("2026-01-01", "2026-12-31", 120000, "ANUAL")], "2026-07")).toBe(10000);
});

test("mês parcial custa só os dias em vigor", () => {
  expect(costInMonth([period("2026-04-16", "2027-04-15", 30000)], "2026-04")).toBe(15000);
  expect(costInMonth([period("2026-04-16", "2027-04-15", 30000)], "2026-03")).toBe(0);
  expect(costInMonth([period("2026-04-16", "2027-04-15", null)], "2026-04")).toBe(0);
});

test("renovar no meio do mês não conta duas vezes", () => {
  const periods = [period("2025-04-16", "2026-04-15", 30000), period("2026-04-16", "2027-04-15", 60000)];
  expect(costInMonth(periods, "2026-04")).toBe(45000);
});

test("lista meses atravessando o ano", () => {
  expect(monthsFrom("2026-11", 4)).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
});

test("planilha protege separadores e não executa fórmulas", () => {
  expect(toCsv([["Nome", "Valor"], ['Loja; "Centro"', "1,50"], ["=SOMA(A1)", "+55"], ["linha\nnova", ""]])).toBe(
    '\uFEFFNome;Valor\r\n"Loja; ""Centro""";1,50\r\n\'=SOMA(A1);\'+55\r\n"linha\nnova";\r\n',
  );
});
