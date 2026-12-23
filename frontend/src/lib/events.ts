import type { ContractDetail } from "@vigente/backend/server/contracts";

type Event = ContractDetail["events"][number];

export const eventTitles: Record<Event["type"], string> = {
  CRIADO: "Contrato cadastrado",
  EDITADO: "Dados alterados",
  RENOVADO: "Contrato renovado",
  RENEGOCIACAO: "Renegociação iniciada",
  ENCERRAMENTO: "Decisão: encerrar",
  REABERTO: "Encerramento desfeito",
  NOTA: "Nota",
};

export const describeEvent = ({ type, text, authorName }: Event) =>
  `${eventTitles[type]}${text ? ` (${text})` : ""}, por ${authorName}.`;
