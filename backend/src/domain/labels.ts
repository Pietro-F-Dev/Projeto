import type { OrderStatus } from "./order-status";
import type { Role } from "./permissions";

export const roleLabels: Record<Role, string> = {
  DONO: "Dono",
  ATENDENTE: "Atendente",
  TECNICO: "Técnico",
};

export const statusLabels: Record<OrderStatus, string> = {
  RECEBIDO: "Recebido",
  EM_ANALISE: "Em análise",
  AGUARDANDO_APROVACAO: "Aguardando aprovação",
  EM_CONSERTO: "Em conserto",
  PRONTO: "Pronto",
  DEVOLUCAO_PENDENTE: "Devolução pendente",
  ENTREGUE: "Entregue",
  DEVOLVIDO: "Devolvido",
};
