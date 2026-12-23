"use server";

import { redirect } from "next/navigation";
import { toActionState, type ActionState } from "@/lib/action-state";
import { requireUser } from "@/lib/session";
import { acceptInvite } from "@bancada/backend/server/invites";

export async function acceptInviteAction(token: string): Promise<ActionState> {
  const user = await requireUser();
  const state = await toActionState(async () => {
    await acceptInvite(user.id, token);
  });
  if (state.error) return state;
  redirect("/painel");
}
