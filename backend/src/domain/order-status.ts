import { can, type Permission, type Role } from "./permissions";

export const orderStatuses = [
  "RECEBIDO",
  "EM_ANALISE",
  "AGUARDANDO_APROVACAO",
  "EM_CONSERTO",
  "PRONTO",
  "DEVOLUCAO_PENDENTE",
  "ENTREGUE",
  "DEVOLVIDO",
] as const;

export type OrderStatus = (typeof orderStatuses)[number];

/** TEAM: botão da equipe. QUOTE: só acontece junto com um orçamento (fase 3). */
export type Trigger = "TEAM" | "QUOTE";
export type Transition = { permission: Permission; trigger: Trigger };

const work: Transition = { permission: "order.work", trigger: "TEAM" };
const giveUp: Transition = { permission: "order.sendToReturn", trigger: "TEAM" };
const handOver: Transition = { permission: "order.handOver", trigger: "TEAM" };
const quote: Transition = { permission: "quote.manage", trigger: "QUOTE" };
const answer: Transition = { permission: "quote.recordAnswer", trigger: "QUOTE" };

// O que não está aqui é proibido.
const transitions: Record<OrderStatus, Partial<Record<OrderStatus, Transition>>> = {
  RECEBIDO: { EM_ANALISE: work, DEVOLUCAO_PENDENTE: giveUp },
  EM_ANALISE: { AGUARDANDO_APROVACAO: quote, DEVOLUCAO_PENDENTE: giveUp },
  AGUARDANDO_APROVACAO: {
    AGUARDANDO_APROVACAO: quote,
    EM_CONSERTO: answer,
    DEVOLUCAO_PENDENTE: answer,
  },
  EM_CONSERTO: { PRONTO: work, AGUARDANDO_APROVACAO: quote, DEVOLUCAO_PENDENTE: giveUp },
  PRONTO: { ENTREGUE: handOver },
  DEVOLUCAO_PENDENTE: { AGUARDANDO_APROVACAO: quote, DEVOLVIDO: handOver },
  ENTREGUE: {},
  DEVOLVIDO: {},
};

export function findTransition(from: OrderStatus, to: OrderStatus): Transition | null {
  return transitions[from][to] ?? null;
}

/** Etapas para onde esta pessoa pode levar a ordem com um botão. */
export function teamActions(from: OrderStatus, role: Role): OrderStatus[] {
  return orderStatuses.filter((to) => {
    const transition = findTransition(from, to);
    return transition?.trigger === "TEAM" && can(role, transition.permission);
  });
}

export function isFinal(status: OrderStatus): boolean {
  return Object.keys(transitions[status]).length === 0;
}

const STALE_AFTER_MS = 3 * 24 * 60 * 60 * 1000;

/** Orçamento sem resposta há 3 dias ou mais. */
export function isStale(status: OrderStatus, since: Date, now: Date): boolean {
  return status === "AGUARDANDO_APROVACAO" && now.getTime() - since.getTime() >= STALE_AFTER_MS;
}
