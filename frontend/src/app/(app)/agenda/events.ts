import type { Month } from "@vigente/backend/domain/costs";
import type { PlainDate } from "@vigente/backend/domain/dates";
import type { AgendaEvent } from "@vigente/backend/server/agenda";

const monthFormat = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
const dayFormat = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" });

export const monthTitle = (month: Month) => monthFormat.format(new Date(`${month}-01T00:00:00Z`));
export const dayName = (date: PlainDate) => dayFormat.format(new Date(`${date}T00:00:00Z`));

/** Contrato para abrir, texto e chave de cada item da agenda. */
export const eventInfo = (event: AgendaEvent) =>
  event.kind === "LEMBRETE"
    ? { id: event.reminder.id, title: event.reminder.text, contractId: event.reminder.contractId }
    : { id: `${event.contract.id}-${event.kind}`, title: event.contract.title, contractId: event.contract.id };

/** No celular, cada item vira um ponto. */
export function dotColor(event: AgendaEvent): string {
  if (event.kind === "LEMBRETE") return "bg-chart-blue";
  return event.kind === "FIM" && event.contract.situation !== "VENCIDO" ? "bg-input" : eventColor(event);
}

/** As cores do resto do sistema: verde em dia, amarelo pede decisão, vermelho passou. O fim é neutro e o lembrete, azul. */
export function eventColor(event: AgendaEvent): string {
  if (event.kind === "LEMBRETE") return "bg-sky text-foreground shadow-[inset_3px_0_0_var(--chart-blue)]";
  const { kind, contract } = event;
  // Venceu sem ninguém decidir: o fim também pede atenção.
  if (kind === "FIM" && contract.situation !== "VENCIDO") return "bg-card text-foreground ring-1 ring-input ring-inset";
  switch (contract.situation) {
    case "DECIDIR":
      return "bg-highlight text-pine";
    case "PRAZO_PERDIDO":
    case "VENCIDO":
      return "bg-tomato text-pine";
    default:
      return "bg-primary text-primary-foreground";
  }
}

export function eventText(event: AgendaEvent): string {
  if (event.kind === "LEMBRETE")
    return `Lembrete${event.reminder.daysLeft < 0 ? " atrasado" : ""} para ${event.reminder.assigneeName ?? "toda a equipe"}, ${event.reminder.contractTitle}`;
  const { kind, contract } = event;
  if (kind === "DECIDIR") {
    if (contract.daysToDecide < 0) return "Prazo para avisar terminou";
    return "Último dia para avisar";
  }
  if (contract.daysToEnd < 0) return "Período terminou";
  return contract.autoRenews && contract.decision !== "ENCERRAR" ? "Renova sozinho depois deste dia" : "Último dia do contrato";
}
