import "server-only";
import { adjusted, type AdjustRule, type IndexRate, type PriceIndex } from "../domain/adjustment";
import { indexSources } from "../domain/index-sources";
import { can, type Actor } from "../domain/permissions";
import { prisma } from "./db";

const HOUR = 3_600_000;
const FRESH = 24 * HOUR;
const RETRY = HOUR;
const TIMEOUT_MS = 4000;

type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

/** Só na memória: evita que cada página espere por uma fonte que está fora do ar. */
const failedAt = new Map<PriceIndex, number>();

/** Último acumulado publicado. Se a fonte cair, vale o que já estava guardado. */
export async function latestIndex(index: PriceIndex, now = new Date(), fetcher: Fetcher = fetch): Promise<IndexRate | null> {
  const saved = await prisma.indexRate.findUnique({ where: { index } });
  const current = saved && { month: saved.month, percent: saved.percent };
  if (saved && now.getTime() - saved.checkedAt.getTime() < FRESH) return current;
  const failure = failedAt.get(index);
  if (failure !== undefined && Math.abs(now.getTime() - failure) < RETRY) return current;

  const { url, read } = indexSources[index];
  try {
    const response = await fetcher(url, { signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
    const rate = response.ok ? read(await response.json()) : null;
    if (!rate) throw new Error(`resposta inesperada (${response.status})`);
    // Duas visitas ao mesmo tempo gravam o mesmo valor: a segunda não é erro.
    await prisma.$executeRaw`
      INSERT INTO "index_rate" ("index", "month", "percent", "checkedAt")
      VALUES (${index}::"AdjustRule", ${rate.month}, ${rate.percent}, ${now})
      ON CONFLICT ("index") DO UPDATE SET "month" = EXCLUDED."month", "percent" = EXCLUDED."percent", "checkedAt" = EXCLUDED."checkedAt"`;
    failedAt.delete(index);
    return rate;
  } catch (error) {
    failedAt.set(index, now.getTime());
    console.warn(`Índice ${index} não atualizado:`, error instanceof Error ? error.message : error);
    return current;
  }
}

type Adjustable = {
  adjustBy: AdjustRule | null;
  adjustPercent: number | null;
  money?: { amountCents: number | null };
};

/** Quanto o contrato deve passar a custar, na mesma cobrança. Sem `month`, o percentual é o do contrato. */
export async function getExpectedRenewal(actor: Actor, contract: Adjustable, now = new Date(), fetcher?: Fetcher) {
  const { adjustBy, adjustPercent, money } = contract;
  if (!can(actor.role, "contract.viewAmount") || !adjustBy || money?.amountCents == null) return null;
  const rate = adjustBy === "FIXO" ? { percent: adjustPercent ?? 0, month: null } : await latestIndex(adjustBy, now, fetcher);
  return rate && { percent: rate.percent, month: rate.month, amountCents: adjusted(money.amountCents, rate.percent) };
}

export type ExpectedRenewal = NonNullable<Awaited<ReturnType<typeof getExpectedRenewal>>>;
