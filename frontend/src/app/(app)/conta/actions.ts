"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { toActionState, type ActionState } from "@/lib/action-state";
import { getSession, requireUser } from "@/lib/session";
import { changePassword, deleteAccount, renameUser } from "@vigente/backend/server/account";

export async function renameAction(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  return toActionState(async () => {
    await renameUser(user.id, String(form.get("name") ?? ""));
    revalidatePath("/", "layout");
  });
}

export async function changePasswordAction(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const token = (await getSession())!.session.token;
  return toActionState(async () => {
    await changePassword(user.id, token, {
      current: String(form.get("current") ?? ""),
      next: String(form.get("next") ?? ""),
    });
    return { savedAt: Date.now() };
  });
}

export async function deleteAccountAction(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const state = await toActionState(() => deleteAccount(user.id, String(form.get("accountPassword") ?? "")));
  if (state.error) return state;
  redirect("/");
}
