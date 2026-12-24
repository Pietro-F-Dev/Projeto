"use server";

import type { Billing } from "@vigente/backend/domain/contract";
import { addQuote, deleteQuote } from "@vigente/backend/server/quotes";
import { revalidatePath } from "next/cache";
import { toActionState, type ActionState } from "@/lib/action-state";
import { requireWriter } from "@/lib/writer";

async function run(change: () => Promise<unknown>): Promise<ActionState> {
  const state = await toActionState(async () => {
    await change();
    return { savedAt: Date.now() };
  });
  // Também quando há erro: a proposta pode ter sido excluída por outra pessoa.
  revalidatePath("/", "layout");
  return state;
}

export async function addQuoteAction(contractId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  const text = (name: string) => String(form.get(name) ?? "");
  return run(() =>
    addQuote(actor, contractId, {
      supplier: text("quoteSupplier"),
      amount: text("quoteAmount"),
      billing: text("quoteBilling") as Billing,
      notes: text("quoteNotes"),
    }),
  );
}

export async function deleteQuoteAction(id: string): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  return run(() => deleteQuote(actor, id));
}
