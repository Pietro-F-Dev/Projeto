"use server";

import { revalidatePath } from "next/cache";
import { toActionState, type ActionState } from "@/lib/action-state";
import { requireActor } from "@/lib/session";
import { updateCompany } from "@vigente/backend/server/companies";

export async function updateCompanyAction(_: ActionState, form: FormData): Promise<ActionState> {
  const actor = await requireActor();
  return toActionState(async () => {
    await updateCompany(actor, {
      name: String(form.get("name") ?? ""),
      phone: String(form.get("phone") ?? ""),
    });
    revalidatePath("/", "layout");
    return { success: "Dados salvos." };
  });
}
