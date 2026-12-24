"use server";

import { addReminder, deleteReminder, setReminderDone } from "@vigente/backend/server/reminders";
import { revalidatePath } from "next/cache";
import { toActionState, type ActionState } from "@/lib/action-state";
import { requireWriter } from "@/lib/writer";

async function run(change: () => Promise<unknown>): Promise<ActionState> {
  const state = await toActionState(async () => {
    await change();
    return { savedAt: Date.now() };
  });
  // Também quando há erro: o lembrete pode ter sido excluído por outra pessoa.
  revalidatePath("/", "layout");
  return state;
}

export async function addReminderAction(contractId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  const text = (name: string) => String(form.get(name) ?? "");
  return run(() =>
    addReminder(actor, contractId, { text: text("reminder"), date: text("reminderDate"), assigneeId: text("assigneeId") }),
  );
}

export async function setReminderDoneAction(id: string, done: boolean): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  return run(() => setReminderDone(actor, id, done));
}

export async function deleteReminderAction(id: string): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  return run(() => deleteReminder(actor, id));
}
