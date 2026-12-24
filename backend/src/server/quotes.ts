import "server-only";
import { billings, type Billing } from "../domain/contract";
import { AppError } from "../domain/errors";
import { parseMoney } from "../domain/money";
import type { Actor } from "../domain/permissions";
import { assertCan } from "./actor";
import { prisma } from "./db";
import { optionalText, requiredText, requireId } from "./validation";

const MAX_QUOTES = 10;

export type QuoteInput = { supplier: string; amount: string; billing: Billing; notes?: string };

const invalid = (message: string) => new AppError("INVALID", message);

/** As propostas do período atual. As de períodos já renovados ficam guardadas, mas não aparecem. */
export async function listQuotes(actor: Actor, contractId: string) {
  assertCan(actor, "contract.viewAmount");
  const { companyId } = actor;
  const contract = await prisma.contract.findFirst({ where: { id: contractId, companyId }, select: { endsOn: true } });
  if (!contract) return [];
  return prisma.quote.findMany({
    where: { contractId, companyId, forEndsOn: contract.endsOn },
    select: { id: true, supplier: true, amountCents: true, billing: true, notes: true },
    orderBy: { createdAt: "asc" },
  });
}

export async function addQuote(actor: Actor, contractId: string, input: QuoteInput): Promise<{ id: string }> {
  requireId(contractId);
  assertCan(actor, "contract.manage");
  assertCan(actor, "contract.viewAmount");
  const { companyId, userId } = actor;
  const supplier = requiredText(input.supplier, 100, "Informe quem fez a proposta, com até 100 caracteres.");
  const amountCents = parseMoney(String(input.amount ?? ""));
  if (!amountCents) throw invalid("Confira o valor da proposta. Exemplo: 1.250,00.");
  if (!billings.includes(input.billing)) throw invalid("Escolha se o valor é por mês ou por ano.");
  const notes = optionalText(input.notes, 300, "A observação pode ter até 300 caracteres.");
  return prisma.$transaction(async (tx) => {
    // Trava o contrato: dois envios juntos não passam do limite, nem gravam num período recém-renovado.
    const [contract] = await tx.$queryRaw<{ endsOn: Date }[]>`
      SELECT "endsOn" FROM "contract" WHERE "id" = ${contractId} AND "companyId" = ${companyId} FOR UPDATE`;
    if (!contract) throw new AppError("NOT_FOUND", "Este contrato não foi encontrado.");
    const forEndsOn = contract.endsOn;
    if ((await tx.quote.count({ where: { contractId, forEndsOn } })) >= MAX_QUOTES)
      throw invalid(`Cada contrato aceita até ${MAX_QUOTES} propostas. Exclua uma para adicionar outra.`);
    return tx.quote.create({
      data: { companyId, contractId, forEndsOn, supplier, amountCents, billing: input.billing, notes, createdById: userId },
      select: { id: true },
    });
  });
}

export async function deleteQuote(actor: Actor, id: string): Promise<void> {
  requireId(id);
  assertCan(actor, "contract.manage");
  const { count } = await prisma.quote.deleteMany({ where: { id, companyId: actor.companyId } });
  if (count === 0) throw new AppError("NOT_FOUND", "Esta proposta não foi encontrada.");
}
