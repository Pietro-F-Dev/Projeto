import type { ContractDecision, Situation } from "@vigente/backend/domain/contract";
import { situationLabels } from "@vigente/backend/domain/labels";
import { cn } from "@/lib/utils";

export const situationColors: Record<Situation, string> = {
  DECIDIR: "bg-warning",
  PRAZO_PERDIDO: "bg-destructive",
  VENCIDO: "bg-destructive",
  EM_DIA: "bg-primary",
  ENCERRANDO: "bg-input",
  ENCERRADO: "bg-input",
};

export function SituationBadge({ situation, decision }: { situation: Situation; decision: ContractDecision }) {
  return (
    <span className="grid gap-0.5 text-sm">
      <span className="flex items-center gap-2 font-medium whitespace-nowrap">
        <span aria-hidden="true" className={cn("size-2.5 rounded-full", situationColors[situation])} />
        <span data-testid="situacao">{situationLabels[situation]}</span>
      </span>
      {decision === "RENEGOCIAR" && <span className="pl-4.5 text-muted-foreground">Em renegociação</span>}
    </span>
  );
}
