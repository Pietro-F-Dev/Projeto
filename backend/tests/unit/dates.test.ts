import { expect, test } from "vitest";
import {
  addDays,
  addMonths,
  calendarDaysBetween,
  daysBetween,
  formatPlainDate,
  nextPeriodEnd,
  parsePlainDate,
  todayInSaoPaulo,
} from "../../src/domain/dates";

test("conta dias do calendário de São Paulo, não blocos de 24 horas", () => {
  const opened = new Date("2027-01-04T21:00:00Z"); // 18h do dia 4
  expect(calendarDaysBetween(opened, new Date("2027-01-05T02:59:00Z"))).toBe(0); // 23h59 do dia 4
  expect(calendarDaysBetween(opened, new Date("2027-01-05T13:00:00Z"))).toBe(1); // 10h do dia 5
  expect(calendarDaysBetween(opened, new Date("2027-01-01T13:00:00Z"))).toBe(0);
});

test("reconhece só datas que existem", () => {
  expect(parsePlainDate("2027-02-28")).toBe("2027-02-28");
  for (const bad of ["2027-02-29", "2027-13-01", "28/02/2027", "", "0001-01-01", "2027-2-8", "99999-01-01"])
    expect(parsePlainDate(bad), bad).toBeNull();
  expect(parsePlainDate("2028-02-29")).toBe("2028-02-29");
});

test("soma dias e meses sem depender de fuso", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(addDays("2026-12-31", -60)).toBe("2026-11-01");
  expect(daysBetween("2026-11-01", "2026-12-31")).toBe(60);
  expect(addMonths("2027-01-31", 1)).toBe("2027-02-28");
  expect(addMonths("2027-11-15", 3)).toBe("2028-02-15");
});

test("sugere o próximo período com a mesma duração", () => {
  expect(nextPeriodEnd("2026-01-01", "2026-12-31")).toBe("2027-12-31");
  expect(nextPeriodEnd("2026-03-15", "2026-09-14")).toBe("2027-03-14");
  expect(nextPeriodEnd("2027-03-01", "2028-02-29")).toBe("2029-02-28");
  // Muita gente escreve um ano como 01/01 a 01/01.
  expect(nextPeriodEnd("2026-01-01", "2027-01-01")).toBe("2028-01-01");
  expect(nextPeriodEnd("2026-01-01", "2026-01-10")).toBe("2026-01-20");
});

test("hoje é o dia em São Paulo", () => {
  expect(todayInSaoPaulo(new Date("2027-01-02T02:59:00Z"))).toBe("2027-01-01");
  expect(formatPlainDate("2027-01-02")).toBe("02/01/2027");
});
