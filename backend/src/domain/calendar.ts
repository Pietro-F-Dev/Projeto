import { addDays, type PlainDate } from "./dates";

export type CalendarEvent = {
  uid: string;
  /** Cresce a cada mudança, para a agenda trocar o evento em vez de repetir. */
  sequence: number;
  date: PlainDate;
  title: string;
  description: string;
};

const escape = (text: string) => text.replace(/[\\,;]/g, "\\$&").replace(/\r\n?|\n/g, "\\n");
const compact = (date: PlainDate) => date.replaceAll("-", "");
const bytes = new TextEncoder();

/** O formato pede linhas de até 75 bytes. A continuação começa com um espaço. */
function fold(line: string): string {
  let result = "";
  let size = 0;
  for (const char of line) {
    const length = bytes.encode(char).length;
    if (size + length > 75) {
      result += "\r\n ";
      size = 1;
    }
    result += char;
    size += length;
  }
  return result;
}

/** Agenda no formato iCalendar, lido por Google Agenda, Outlook e iPhone. */
export function toIcs(events: CalendarEvent[], now: Date): string {
  const stamp = `${now.toISOString().slice(0, 19).replace(/[-:]/g, "")}Z`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Vigente//Prazos//PT-BR",
    "X-WR-CALNAME:Vigente: datas limite",
    "REFRESH-INTERVAL;VALUE=DURATION:PT12H",
    ...events.flatMap(({ uid, sequence, date, title, description }) => [
      "BEGIN:VEVENT",
      `UID:${uid}@vigente`,
      `DTSTAMP:${stamp}`,
      `SEQUENCE:${sequence}`,
      `DTSTART;VALUE=DATE:${compact(date)}`,
      `DTEND;VALUE=DATE:${compact(addDays(date, 1))}`,
      `SUMMARY:${escape(title)}`,
      `DESCRIPTION:${escape(description)}`,
      // Não ocupa o horário da pessoa.
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escape(title)}`,
      "TRIGGER:-P7D",
      "END:VALARM",
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ]
    .map((line) => `${fold(line)}\r\n`)
    .join("");
}
