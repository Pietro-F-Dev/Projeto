"use server";

import { listContracts } from "@vigente/backend/server/contract-search";
import { requireActor } from "@/lib/session";

export async function quickSearchAction(query: string) {
  const actor = await requireActor();
  const { contracts } = await listContracts(actor, { query: String(query) });
  return contracts.slice(0, 6).map(({ id, title, supplier, category, situation }) => ({ id, title, supplier, category, situation }));
}
