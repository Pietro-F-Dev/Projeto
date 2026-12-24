import type { ContractDetail } from "@vigente/backend/server/contracts";
import { CircleSlash, Handshake, MessageSquareText, Pencil, Plus, RefreshCw, Undo2, type LucideIcon } from "lucide-react";

type Event = ContractDetail["events"][number];

/** Mesmas cores do resto do sistema: verde segue, amarelo pede atenção, cinza encerra. */
export const eventLooks: Record<Event["type"], { icon: LucideIcon; color: string }> = {
  CRIADO: { icon: Plus, color: "bg-mint" },
  EDITADO: { icon: Pencil, color: "bg-sky" },
  RENOVADO: { icon: RefreshCw, color: "bg-leaf text-pine" },
  RENEGOCIACAO: { icon: Handshake, color: "bg-highlight text-pine" },
  ENCERRAMENTO: { icon: CircleSlash, color: "bg-muted" },
  REABERTO: { icon: Undo2, color: "bg-mint" },
  NOTA: { icon: MessageSquareText, color: "bg-sky" },
};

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
