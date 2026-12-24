import { expect, test } from "vitest";
import { toIcs } from "../../src/domain/calendar";

const now = new Date("2027-03-01T12:00:00Z");
const event = { uid: "abc", sequence: 2, date: "2027-12-31", title: "Decidir: Aluguel", description: "Fim em 01/03/2028." };

test("agenda com um evento de dia inteiro por data limite", () => {
  const ics = toIcs([event], now);
  expect(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n")).toBe(true);
  expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  expect(ics).toContain("\r\nDTSTART;VALUE=DATE:20271231\r\nDTEND;VALUE=DATE:20280101\r\n");
  expect(ics).toContain("\r\nUID:abc@vigente\r\n");
  expect(ics).toContain("\r\nDTSTAMP:20270301T120000Z\r\n");
});

test("texto digitado não cria linhas nem eventos na agenda", () => {
  const ics = toIcs([{ ...event, title: "A, B; C\\D\r\nBEGIN:VEVENT" }], now);
  expect(ics).toContain("SUMMARY:A\\, B\\; C\\\\D\\nBEGIN:VEVENT\r\n");
  expect(ics.match(/^BEGIN:VEVENT\r$/gm)).toHaveLength(1);
});

test("linhas longas são quebradas em até 75 bytes, sem partir acentos", () => {
  const title = "ção".repeat(60);
  const ics = toIcs([{ ...event, title }], now);
  for (const line of ics.split("\r\n")) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75);
  expect(ics.replaceAll("\r\n ", "")).toContain(`SUMMARY:${title}\r\n`);
});
