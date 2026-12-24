const dateTime = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Sao_Paulo",
});

export const formatDateTime = (date: Date) => dateTime.format(date);

const month = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
/** "2026-11" vira "novembro de 2026". */
export const formatMonth = (value: string) => month.format(new Date(`${value}-01T00:00:00Z`));
