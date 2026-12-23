"use server";

import { redirect } from "next/navigation";
import { toActionState, type ActionState } from "@/lib/action-state";
import { requireUser } from "@/lib/session";
import { createCompany } from "@vigente/backend/server/companies";

export async function createCompanyAction(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const state = await toActionState(async () => {
    await createCompany(user.id, String(form.get("name") ?? ""));
  });
  if (state.error) return state;
  redirect("/painel");
}
