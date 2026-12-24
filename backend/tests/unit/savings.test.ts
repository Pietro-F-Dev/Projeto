import { expect, test } from "vitest";
import { savingsOf } from "../../src/domain/savings";

const period = (year: number, amountCents: number | null, proposedCents: number | null = null) => ({
  startsOn: `${year}-01-01`, endsOn: `${year}-12-31`, billing: "MENSAL" as "MENSAL" | "ANUAL", amountCents, proposedCents,
});
const contract = (periods: ReturnType<typeof period>[], extra = {}) => ({ decision: "NENHUMA" as const, autoRenews: true, periods, ...extra });

test("economia é a diferença entre o valor pedido e o combinado", () => {
  expect(savingsOf(contract([period(2026, 1000), period(2027, 1100, 1300)]))).toEqual([
    { kind: "NEGOCIACAO", startsOn: "2027-01-01", endsOn: "2027-12-31", billing: "MENSAL", amountCents: 200 },
  ]);
});

test("sem valor pedido, compara com o período anterior; aumento não é economia", () => {
  expect(savingsOf(contract([period(2026, 1000), period(2027, 900)]))).toMatchObject([{ amountCents: 100 }]);
  expect(savingsOf(contract([period(2026, 1000), period(2027, 1100)]))).toEqual([]);
  expect(savingsOf(contract([period(2026, 1000), period(2027, 1100, 1050)]))).toEqual([]);
  expect(savingsOf(contract([period(2026, null), period(2027, 900)]))).toEqual([]);
  expect(savingsOf(contract([period(2026, 1000), period(2027, null)]))).toEqual([]);
});

test("cobrança anual e mensal são comparadas por mês", () => {
  const yearly = { ...period(2027, 10800), billing: "ANUAL" as "MENSAL" | "ANUAL" };
  expect(savingsOf(contract([period(2026, 1000), yearly]))).toMatchObject([{ billing: "MENSAL", amountCents: 100 }]);
});

test("encerrar conta 12 meses, e só se o contrato renovaria sozinho", () => {
  const ended = { decision: "ENCERRAR" as const };
  expect(savingsOf(contract([period(2026, 1000)], ended))).toEqual([
    { kind: "ENCERRAMENTO", startsOn: "2027-01-01", endsOn: "2027-12-31", billing: "MENSAL", amountCents: 1000 },
  ]);
  expect(savingsOf(contract([period(2026, 1000)], { ...ended, autoRenews: false }))).toEqual([]);
});
