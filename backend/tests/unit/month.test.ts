import { expect, test } from "vitest";
import { monthWeeks, parseMonth } from "../../src/domain/month";

test("o mês vira semanas de domingo a sábado, com vazios nas pontas", () => {
  const march = monthWeeks("2027-03"); // começa na segunda e termina na quarta
  expect(march).toHaveLength(5);
  expect(march[0]).toEqual([null, "2027-03-01", "2027-03-02", "2027-03-03", "2027-03-04", "2027-03-05", "2027-03-06"]);
  expect(march[4]).toEqual(["2027-03-28", "2027-03-29", "2027-03-30", "2027-03-31", null, null, null]);
  // Quatro semanas exatas e seis semanas.
  expect(monthWeeks("2026-02")).toHaveLength(4);
  expect(monthWeeks("2027-05")).toHaveLength(6);
  expect(monthWeeks("2028-02").flat().filter(Boolean)).toHaveLength(29);
});

test("só aceita meses que existem", () => {
  expect(parseMonth("2027-03")).toBe("2027-03");
  for (const wrong of ["2027-13", "2027-3", "27-03", "2027-03-01", "", undefined, ["2027-03"]]) expect(parseMonth(wrong)).toBeNull();
});
