import "server-only";
import { isDemoUser } from "@vigente/backend/domain/demo";
import { AppError } from "@vigente/backend/domain/errors";
import type { Actor } from "@vigente/backend/domain/permissions";
import { limitPerMinute } from "@vigente/backend/server/rate-limit";
import { headers } from "next/headers";
import type { ActionState } from "@/lib/action-state";
import { requireActor } from "@/lib/session";
import { visitorIp } from "@/lib/site";

/**
 * Quem está gravando, com um limite por minuto que ninguém alcança usando o site.
 * Na demonstração a conta é a mesma para todos, então a contagem é por visitante.
 */
export async function requireWriter(max = 40): Promise<{ actor: Actor; refused: ActionState | null }> {
  const actor = await requireActor();
  const who = isDemoUser(actor.userId) ? `demo:${visitorIp(await headers())}` : actor.userId;
  try {
    await limitPerMinute(`gravar${max}:${who}`, max, "Muitas ações seguidas. Aguarde um minuto.");
    return { actor, refused: null };
  } catch (error) {
    if (error instanceof AppError) return { actor, refused: { error: error.message } };
    throw error;
  }
}
