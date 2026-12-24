import "server-only";
import { randomUUID } from "node:crypto";
import { AppError } from "../domain/errors";
import { prisma } from "./db";

const WINDOW_MS = 60_000;

/**
 * Conta mais uma vez e recusa ao passar de `max` por minuto. Fica no banco porque a
 * hospedagem roda várias cópias do servidor.
 */
export async function limitPerMinute(key: string, max: number, message = "Muitas tentativas. Aguarde um minuto."): Promise<void> {
  const now = Date.now();
  const start = BigInt(now - WINDOW_MS);
  const [{ count }] = await prisma.$queryRaw<{ count: number }[]>`
    INSERT INTO "rateLimit" AS r ("id", "key", "count", "lastRequest")
    VALUES (${randomUUID()}, ${key}, 1, ${BigInt(now)})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN r."lastRequest" < ${start} THEN 1 ELSE r."count" + 1 END,
      "lastRequest" = CASE WHEN r."lastRequest" < ${start} THEN EXCLUDED."lastRequest" ELSE r."lastRequest" END
    RETURNING "count"`;
  if (count > max) throw new AppError("INVALID", message);
}

/** Contagens antigas não servem para nada, e guardam endereços de visitantes. */
export const oldLimits = (now: Date) => ({ lastRequest: { lt: BigInt(now.getTime() - 24 * 60 * WINDOW_MS) } });
