"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { toActionState, type ActionState } from "@/lib/action-state";
import { requireWriter } from "@/lib/writer";
import { deleteCompany } from "@vigente/backend/server/account";
import { changePlan } from "@vigente/backend/server/plans";
import type { Plan } from "@vigente/backend/domain/plans";
import { updateCompany } from "@vigente/backend/server/companies";

export async function updateCompanyAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  return toActionState(async () => {
    await updateCompany(actor, {
      name: String(form.get("name") ?? ""),
      phone: String(form.get("phone") ?? ""),
    });
    revalidatePath("/", "layout");
    return { success: "Dados salvos." };
  });
}

export async function deleteCompanyAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  const withAccount = form.get("withAccount") === "1";
  const state = await toActionState(() =>
    deleteCompany(actor, {
      name: String(form.get("confirmName") ?? ""),
      password: String(form.get("companyPassword") ?? ""),
      withAccount,
    }),
  );
  if (state.error) return state;
  redirect(withAccount ? "/" : "/criar-empresa");
}

export async function changePlanAction(plan: Plan): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  return toActionState(async () => {
    await changePlan(actor, plan);
    revalidatePath("/empresa");
  });
}
