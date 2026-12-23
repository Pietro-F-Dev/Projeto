import { expect, test } from "vitest";
import { calendarDaysBetween } from "../../src/domain/dates";

test("conta dias do calendário de São Paulo, não blocos de 24 horas", () => {
  const opened = new Date("2027-01-04T21:00:00Z"); // 18h do dia 4
  expect(calendarDaysBetween(opened, new Date("2027-01-05T02:59:00Z"))).toBe(0); // 23h59 do dia 4
  expect(calendarDaysBetween(opened, new Date("2027-01-05T13:00:00Z"))).toBe(1); // 10h do dia 5
  expect(calendarDaysBetween(opened, new Date("2027-01-01T13:00:00Z"))).toBe(0);
});
