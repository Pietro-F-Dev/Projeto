import type { ContractDecision, Situation } from "@vigente/backend/domain/contract";
import { situationLabels } from "@vigente/backend/domain/labels";
import { cn } from "@/lib/utils";

const tones: Record<Situation, string> = {
  DECIDIR: "bg-accent text-accent-foreground",
  PRAZO_PERDIDO: "bg-destructive text-white",
  VENCIDO: "bg-destructive text-white",
  EM_DIA: "bg-secondary text-secondary-foreground",
  ENCERRANDO: "border border-input",
  ENCERRADO: "border text-muted-foreground",
};

const shape = "inline-block rounded-sm px-2 py-0.5 text-sm font-semibold whitespace-nowrap";

export function SituationBadge({ situation, decision }: { situation: Situation; decision: ContractDecision }) {
  return (
    <span className="flex flex-wrap gap-1.5">
      <span data-testid="situacao" className={cn(shape, tones[situation])}>
        {situationLabels[situation]}
      </span>
      {decision === "RENEGOCIAR" && <span className={cn(shape, "border border-primary text-primary")}>Em renegociação</span>}
    </span>
  );
}
