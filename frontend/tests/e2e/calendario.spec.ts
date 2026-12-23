import { expect, test } from "@playwright/test";
import { boardRows, boardStatus } from "../../src/components/home/year-board-data";

const row = (name: string) => boardRows.find((item) => item.name === name)!;

test("o calendário da página inicial segue as mesmas regras do sistema", () => {
  const rent = row("Aluguel");
  expect(boardStatus(rent, 100).kind).toBe("ok");
  expect(boardStatus(rent, rent.limit - 30).kind).toBe("soon");
  expect(boardStatus(rent, rent.limit).kind).toBe("soon");
  expect(boardStatus(rent, rent.limit + 1).kind).toBe("late");
  const internet = row("Internet");
  expect(boardStatus(internet, internet.decided!.day).label).toBe(internet.decided!.label);
});

test("toda decisão de exemplo acontece antes da data limite", () => {
  for (const { name, limit, end, decided } of boardRows) {
    expect(limit, name).toBeLessThan(end);
    if (decided) expect(decided.day, name).toBeLessThanOrEqual(limit);
  }
});
