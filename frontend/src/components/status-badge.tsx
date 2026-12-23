import { statusLabels } from "@bancada/backend/domain/labels";
import type { OrderStatus } from "@bancada/backend/domain/order-status";
import { cn } from "@/lib/utils";

const tones: Record<OrderStatus, string> = {
  RECEBIDO: "bg-secondary text-secondary-foreground",
  EM_ANALISE: "bg-secondary text-secondary-foreground",
  AGUARDANDO_APROVACAO: "bg-accent text-accent-foreground",
  EM_CONSERTO: "bg-secondary text-secondary-foreground",
  PRONTO: "bg-primary text-primary-foreground",
  DEVOLUCAO_PENDENTE: "bg-accent text-accent-foreground",
  ENTREGUE: "border text-muted-foreground",
  DEVOLVIDO: "border text-muted-foreground",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span data-testid="status" className={cn("rounded-md px-2.5 py-1 text-sm font-medium", tones[status])}>
      {statusLabels[status]}
    </span>
  );
}
