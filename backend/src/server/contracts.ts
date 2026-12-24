import "server-only";
import { adjustRules, parsePercent, type AdjustRule } from "../domain/adjustment";
import {
  availableDecisions,
  billings,
  categories,
  decideBy,
  decisionActions,
  getSituation,
  type Billing,
  type Category,
  type DecisionAction,
} from "../domain/contract";
import { addDays, formatPlainDate, parsePlainDate, todayInSaoPaulo, type PlainDate } from "../domain/dates";
import { isDemoUser } from "../domain/demo";
import { AppError } from "../domain/errors";
import { parseMoney } from "../domain/money";
import { can, type Actor } from "../domain/permissions";
import { searchable } from "../domain/text";
import type { Prisma } from "../generated/prisma/client";
import { assertCan } from "./actor";
import { assertRoom } from "./plans";
import { isUniqueViolation } from "./companies";
import { prisma } from "./db";
import { optionalText, requiredText, requireId } from "./validation";

export type ContractInput = {
  title: string;
  supplier: string;
  category: Category;
  /** Como a pessoa digitou: "1.250,50". Vazio quando não há valor fixo. */
  amount?: string;
  billing: Billing;
  /** Vazio: o contrato não diz. */
  adjustBy?: AdjustRule | "";
  /** Só com FIXO, como digitado: "5,5". */
  adjustPercent?: string;
  startsOn: string;
  endsOn: string;
  noticeDays: number;
  autoRenews: boolean;
  ownerId?: string | null;
  documentUrl?: string;
  notes?: string;
};

export type DecisionInput = {
  action: DecisionAction;
  version: number;
  reason?: string;
  /** Só para renovar. */
  endsOn?: string;
  amount?: string;
  /** Só para renovar: quanto o fornecedor pediu. */
  proposed?: string;
};

const MAX_NOTES = 300;

type Tx = Prisma.TransactionClient;

/** O banco guarda o dia como meia-noite UTC. */
export const toDate = (date: PlainDate) => new Date(`${date}T00:00:00Z`);
export const toPlain = (date: Date): PlainDate => date.toISOString().slice(0, 10);

const invalid = (message: string) => new AppError("INVALID", message);
const notFound = () => new AppError("NOT_FOUND", "Este contrato não foi encontrado.");
const conflict = () =>
  new AppError(
    "CONFLICT",
    "Outra pessoa alterou este contrato. A página já mostra a versão atual: confira e tente de novo.",
  );

function parseDate(value: unknown, message: string): PlainDate {
  const date = parsePlainDate(String(value ?? ""));
  if (!date) throw invalid(message);
  return date;
}

function parseAmount(value: unknown): number | null {
  const text = String(value ?? "").trim();
  if (!text) return null;
  const cents = parseMoney(text);
  if (cents === null) throw invalid("Confira o valor. Exemplo: 1.250,00.");
  return cents;
}

function parseUrl(value: unknown): string | null {
  const text = optionalText(value, 500, "O link do documento pode ter até 500 caracteres.");
  if (!text) return null;
  // Só http e https: um "javascript:" aqui rodaria código no clique.
  if (!/^https?:\/\//i.test(text) || !URL.canParse(text))
    throw invalid("O link do documento precisa começar com https://.");
  return text;
}

function parseAdjustment({ adjustBy, adjustPercent }: ContractInput) {
  if (!adjustBy) return { adjustBy: null, adjustPercent: null };
  if (!adjustRules.includes(adjustBy)) throw invalid("Escolha a regra de reajuste.");
  if (adjustBy !== "FIXO") return { adjustBy, adjustPercent: null };
  const percent = parsePercent(String(adjustPercent ?? ""));
  if (percent === null) throw invalid("Informe o percentual do reajuste, até 100. Exemplo: 5,5.");
  return { adjustBy, adjustPercent: percent };
}

export function parseContract(actor: Actor, input: ContractInput) {
  const title = requiredText(input.title, 100, "Informe o nome do contrato, com até 100 caracteres.");
  const supplier = requiredText(input.supplier, 100, "Informe o fornecedor, com até 100 caracteres.");
  if (!categories.includes(input.category)) throw invalid("Escolha a categoria.");
  if (!billings.includes(input.billing)) throw invalid("Escolha se o valor é por mês ou por ano.");
  const startsOn = parseDate(input.startsOn, "Informe a data de início.");
  const endsOn = parseDate(input.endsOn, "Informe a data de fim.");
  if (endsOn < startsOn) throw invalid("O fim precisa ser depois do início.");
  const { noticeDays } = input;
  if (!Number.isInteger(noticeDays) || noticeDays < 0 || noticeDays > 365)
    throw invalid("Os dias de aviso vão de 0 a 365.");
  const documentUrl = parseUrl(input.documentUrl);
  // Qualquer visitante abre a demonstração: um link ali poderia levar os outros a um golpe.
  if (documentUrl && isDemoUser(actor.userId))
    throw new AppError("FORBIDDEN", "Links de documento ficam desativados na demonstração.");
  return {
    title,
    supplier,
    category: input.category,
    amountCents: parseAmount(input.amount),
    billing: input.billing,
    ...parseAdjustment(input),
    startsOn: toDate(startsOn),
    endsOn: toDate(endsOn),
    noticeDays,
    decideBy: toDate(decideBy(endsOn, noticeDays)),
    autoRenews: input.autoRenews === true,
    ownerId: input.ownerId || null,
    documentUrl,
    notes: optionalText(input.notes, 2000, "As observações podem ter até 2000 caracteres."),
    search: searchable(`${title} ${supplier}`),
  };
}

/** FOR SHARE segura a remoção desta pessoa até a gravação terminar, e vice-versa. */
export async function assertMember(tx: Tx, companyId: string, userId: string | null) {
  if (!userId) return;
  const found = await tx.$queryRaw<unknown[]>`
    SELECT 1 FROM "membership" WHERE "userId" = ${userId} AND "companyId" = ${companyId} FOR SHARE`;
  if (found.length === 0) throw invalid("Escolha um responsável da equipe.");
}

export async function createContract(
  actor: Actor,
  requestId: string,
  input: ContractInput,
): Promise<{ id: string }> {
  assertCan(actor, "contract.manage");
  const { companyId, userId } = actor;
  requiredText(requestId, 100, "Recarregue a página e tente de novo.");
  const data = parseContract(actor, input);
  try {
    return await prisma.$transaction(async (tx) => {
      await assertMember(tx, companyId, data.ownerId);
      // Um envio repetido não ocupa outra vaga: segue e cai na chave única, tratada abaixo.
      const repeated = await tx.contract.count({ where: { companyId, requestId } });
      if (!repeated) await assertRoom(tx, companyId, "contracts");
      return tx.contract.create({
        data: {
          ...data,
          companyId,
          requestId,
          createdById: userId,
          events: { create: { companyId, type: "CRIADO", authorId: userId } },
        },
        select: { id: true },
      });
    });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    // O mesmo envio chegou duas vezes: devolve o contrato que já foi criado.
    const saved = await prisma.contract.findUniqueOrThrow({
      where: { companyId_requestId: { companyId, requestId } },
    });
    // A resposta se perdeu e a pessoa corrigiu algo antes de reenviar: não dá para fingir que salvou.
    if (changedFields(saved, data).length > 0)
      throw new AppError(
        "CONFLICT",
        "O envio anterior já tinha salvado este contrato, com os dados de antes. Abra-o em Contratos para corrigir.",
      );
    return { id: saved.id };
  }
}

export async function getContract(actor: Actor, id: string, now = new Date()) {
  const seesMoney = can(actor.role, "contract.viewAmount");
  const contract = await prisma.contract.findFirst({
    where: { id, companyId: actor.companyId },
    select: {
      id: true,
      title: true,
      supplier: true,
      category: true,
      billing: true,
      adjustBy: true,
      adjustPercent: true,
      startsOn: true,
      endsOn: true,
      noticeDays: true,
      decideBy: true,
      autoRenews: true,
      decision: true,
      notes: true,
      version: true,
      // Para o leitor, valor e documento nem saem do banco.
      amountCents: seesMoney,
      proposedCents: seesMoney,
      documentUrl: seesMoney,
      owner: { select: { id: true, name: true } },
      periods: {
        orderBy: { startsOn: "desc" },
        select: { id: true, startsOn: true, endsOn: true, billing: true, amountCents: seesMoney },
      },
      events: {
        orderBy: { createdAt: "desc" },
        select: { id: true, type: true, text: true, createdAt: true, author: { select: { name: true } } },
      },
    },
  });
  if (!contract) throw notFound();
  const { amountCents, proposedCents, documentUrl, periods, events, ...rest } = contract;
  const dates = { endsOn: toPlain(contract.endsOn), decideBy: toPlain(contract.decideBy) };
  const today = todayInSaoPaulo(now);
  const situation = getSituation({ decision: contract.decision, ...dates }, today);
  const renewedAhead = periods.length > 0 && toPlain(contract.startsOn) > today;
  return {
    ...rest,
    ...dates,
    startsOn: toPlain(contract.startsOn),
    situation,
    money: seesMoney ? { amountCents, proposedCents, documentUrl } : undefined,
    periods: periods.map((period) => ({
      ...period,
      startsOn: toPlain(period.startsOn),
      endsOn: toPlain(period.endsOn),
    })),
    events: events.map(({ author, ...event }) => ({ ...event, authorName: author.name })),
    actions: can(actor.role, "contract.manage") ? availableDecisions(situation, contract.decision, renewedAhead) : [],
  };
}

export type ContractDetail = Awaited<ReturnType<typeof getContract>>;

type Change = {
  data: Prisma.ContractUncheckedUpdateManyInput;
  event: { type: "EDITADO" | "RENOVADO" | "RENEGOCIACAO" | "ENCERRAMENTO" | "REABERTO"; text: string | null };
};

/** Toda alteração passa por aqui: confere a versão vista e grava mudança e histórico juntos. */
async function changeContract(
  actor: Actor,
  id: string,
  version: number,
  decide: (contract: Prisma.ContractModel, tx: Tx) => Promise<Change | null>,
): Promise<void> {
  assertCan(actor, "contract.manage");
  requireId(id);
  const { companyId, userId } = actor;
  await prisma.$transaction(async (tx) => {
    const contract = await tx.contract.findFirst({ where: { id, companyId } });
    if (!contract) throw notFound();
    if (contract.version !== version) throw conflict();
    const change = await decide(contract, tx);
    if (!change) return;
    // A versão no filtro resolve a disputa: só a primeira gravação encontra a linha.
    const { count } = await tx.contract.updateMany({
      where: { id, companyId, version },
      data: { ...change.data, version: { increment: 1 } },
    });
    if (count !== 1) throw conflict();
    await tx.contractEvent.create({ data: { ...change.event, companyId, contractId: id, authorId: userId } });
  });
}

const situationOf = (contract: Prisma.ContractModel, now: Date) =>
  getSituation(
    { decision: contract.decision, endsOn: toPlain(contract.endsOn), decideBy: toPlain(contract.decideBy) },
    todayInSaoPaulo(now),
  );

const fieldNames = {
  title: "nome",
  supplier: "fornecedor",
  category: "categoria",
  amountCents: "valor",
  billing: "cobrança",
  adjustBy: "reajuste",
  adjustPercent: "percentual do reajuste",
  startsOn: "início",
  endsOn: "fim",
  noticeDays: "dias de aviso",
  autoRenews: "renovação automática",
  ownerId: "responsável",
  documentUrl: "documento",
  notes: "observações",
} as const;

function changedFields(contract: Prisma.ContractModel, data: ReturnType<typeof parseContract>) {
  const fields = Object.keys(fieldNames) as (keyof typeof fieldNames)[];
  return fields.filter((field) => contract[field]?.valueOf() !== data[field]?.valueOf());
}

const lastPeriod = (tx: Tx, contractId: string) =>
  tx.contractPeriod.findFirst({ where: { contractId }, orderBy: { startsOn: "desc" } });

export async function updateContract(
  actor: Actor,
  id: string,
  version: number,
  input: ContractInput,
  now = new Date(),
): Promise<void> {
  assertCan(actor, "contract.manage");
  const data = parseContract(actor, input);
  await changeContract(actor, id, version, async (contract, tx) => {
    if (situationOf(contract, now) === "ENCERRADO") throw invalid("Este contrato já foi encerrado.");
    const changed = changedFields(contract, data);
    if (changed.length === 0) return null;
    if (changed.includes("startsOn")) {
      const previous = await lastPeriod(tx, id);
      if (previous && data.startsOn <= previous.endsOn)
        throw invalid(`O início precisa ser depois de ${formatPlainDate(toPlain(previous.endsOn))}, fim do período anterior.`);
    }
    // As propostas acompanham a correção da data: o período continua o mesmo.
    if (changed.includes("endsOn"))
      await tx.quote.updateMany({ where: { contractId: id, forEndsOn: contract.endsOn }, data: { forEndsOn: data.endsOn } });
    if (changed.includes("ownerId")) await assertMember(tx, actor.companyId, data.ownerId);
    // Só os nomes dos campos: o leitor vê o histórico, mas não os valores.
    const text = changed.map((field) => fieldNames[field]).join(", ");
    return {
      // O valor pedido valia para a cobrança antiga: comparar com a nova enganaria.
      data: changed.includes("billing") ? { ...data, proposedCents: null } : data,
      event: { type: "EDITADO", text: text[0].toUpperCase() + text.slice(1) },
    };
  });
}

export async function decideContract(
  actor: Actor,
  id: string,
  input: DecisionInput,
  now = new Date(),
): Promise<void> {
  assertCan(actor, "contract.manage");
  const { action } = input;
  await changeContract(actor, id, input.version, async (contract, tx) => {
    const previous = await lastPeriod(tx, id);
    const renewedAhead = previous !== null && toPlain(contract.startsOn) > todayInSaoPaulo(now);
    const allowed = availableDecisions(situationOf(contract, now), contract.decision, renewedAhead);
    if (!decisionActions.includes(action) || !allowed.includes(action))
      throw invalid("Esta decisão não está disponível agora.");

    const reason = optionalText(input.reason, 500, "O motivo pode ter até 500 caracteres.");
    if (action === "RENEGOCIAR")
      return { data: { decision: "RENEGOCIAR" }, event: { type: "RENEGOCIACAO", text: reason } };
    if (action === "REABRIR") return { data: { decision: "NENHUMA" }, event: { type: "REABERTO", text: reason } };
    if (action === "DESFAZER_RENOVACAO" && previous) {
      await tx.contractPeriod.delete({ where: { id: previous.id } });
      const { startsOn, endsOn, amountCents, proposedCents, billing } = previous;
      return {
        data: {
          decision: "NENHUMA",
          startsOn,
          endsOn,
          amountCents,
          proposedCents,
          billing,
          decideBy: toDate(decideBy(toPlain(endsOn), contract.noticeDays)),
        },
        event: { type: "EDITADO", text: `Renovação desfeita.${reason ? ` ${reason}` : ""}` },
      };
    }
    if (action === "ENCERRAR") {
      if (!reason) throw invalid("Explique por que o contrato será encerrado.");
      return { data: { decision: "ENCERRAR" }, event: { type: "ENCERRAMENTO", text: reason } };
    }

    const endsOn = parseDate(input.endsOn, "Informe até quando vai o novo período.");
    const startsOn = addDays(toPlain(contract.endsOn), 1);
    if (endsOn < startsOn)
      throw invalid(`O novo fim precisa ser depois de ${formatPlainDate(toPlain(contract.endsOn))}.`);
    const newAmount = parseAmount(input.amount);
    const proposed = parseAmount(input.proposed);
    if (proposed !== null && newAmount === null) throw invalid("Para registrar o valor pedido, informe também o novo valor.");
    const { amountCents, proposedCents, billing } = contract;
    await tx.contractPeriod.create({
      data: { contractId: id, startsOn: contract.startsOn, endsOn: contract.endsOn, amountCents, proposedCents, billing },
    });
    return {
      data: {
        decision: "NENHUMA",
        startsOn: toDate(startsOn),
        endsOn: toDate(endsOn),
        decideBy: toDate(decideBy(endsOn, contract.noticeDays)),
        amountCents: newAmount,
        proposedCents: proposed,
      },
      event: {
        type: "RENOVADO",
        text: `Novo fim: ${formatPlainDate(endsOn)}.${reason ? ` ${reason}` : ""}`,
      },
    };
  });
}

/** Notas não alteram o contrato, então não disputam versão e valem até depois do encerramento. */
export async function addNote(actor: Actor, id: string, note: string): Promise<void> {
  assertCan(actor, "contract.manage");
  requireId(id);
  const text = requiredText(note, 2000, "Escreva a nota, com até 2000 caracteres.");
  const { companyId, userId } = actor;
  if (!(await prisma.contract.findFirst({ where: { id, companyId }, select: { id: true } }))) throw notFound();
  if ((await prisma.contractEvent.count({ where: { contractId: id, type: "NOTA" } })) >= MAX_NOTES)
    throw invalid(`Cada contrato aceita até ${MAX_NOTES} notas.`);
  await prisma.contractEvent.create({
    data: { companyId, contractId: id, type: "NOTA", text, authorId: userId },
  });
}
