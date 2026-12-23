import { expect, test } from "vitest";
import {
  findTransition,
  isFinal,
  isStale,
  orderStatuses,
  teamActions,
  type OrderStatus,
} from "../../src/domain/order-status";

// Cópia da seção 4 do documento do projeto. Qualquer par ausente é proibido.
const allowed: Record<string, string> = {
  "RECEBIDO>EM_ANALISE": "order.work TEAM",
  "RECEBIDO>DEVOLUCAO_PENDENTE": "order.sendToReturn TEAM",
  "EM_ANALISE>DEVOLUCAO_PENDENTE": "order.sendToReturn TEAM",
  "EM_CONSERTO>DEVOLUCAO_PENDENTE": "order.sendToReturn TEAM",
  "EM_CONSERTO>PRONTO": "order.work TEAM",
  "PRONTO>ENTREGUE": "order.handOver TEAM",
  "DEVOLUCAO_PENDENTE>DEVOLVIDO": "order.handOver TEAM",
  "EM_ANALISE>AGUARDANDO_APROVACAO": "quote.manage QUOTE",
  "AGUARDANDO_APROVACAO>AGUARDANDO_APROVACAO": "quote.manage QUOTE",
  "EM_CONSERTO>AGUARDANDO_APROVACAO": "quote.manage QUOTE",
  "DEVOLUCAO_PENDENTE>AGUARDANDO_APROVACAO": "quote.manage QUOTE",
  "AGUARDANDO_APROVACAO>EM_CONSERTO": "quote.recordAnswer QUOTE",
  "AGUARDANDO_APROVACAO>DEVOLUCAO_PENDENTE": "quote.recordAnswer QUOTE",
};

test("são 8 etapas", () => expect(orderStatuses).toHaveLength(8));

for (const from of orderStatuses)
  for (const to of orderStatuses)
    test(`${from} → ${to}`, () => {
      const found = findTransition(from, to);
      expect(found ? `${found.permission} ${found.trigger}` : undefined).toBe(allowed[`${from}>${to}`]);
    });

test("ações por botão respeitam papel e origem", () => {
  expect(teamActions("PRONTO", "TECNICO")).toEqual([]);
  expect(teamActions("PRONTO", "ATENDENTE")).toEqual(["ENTREGUE"]);
  expect(teamActions("RECEBIDO", "TECNICO")).toEqual(["EM_ANALISE", "DEVOLUCAO_PENDENTE"]);
  expect(teamActions("AGUARDANDO_APROVACAO", "DONO")).toEqual([]);
});

test("só entregue e devolvido são finais", () => {
  expect(orderStatuses.filter(isFinal)).toEqual<OrderStatus[]>(["ENTREGUE", "DEVOLVIDO"]);
});

test("aprovação parada há 3 dias é destacada", () => {
  const since = new Date("2027-01-01T12:00:00Z");
  expect(isStale("AGUARDANDO_APROVACAO", since, new Date("2027-01-04T11:59:59Z"))).toBe(false);
  expect(isStale("AGUARDANDO_APROVACAO", since, new Date("2027-01-04T12:00:00Z"))).toBe(true);
  expect(isStale("PRONTO", since, new Date("2027-02-01T12:00:00Z"))).toBe(false);
});
