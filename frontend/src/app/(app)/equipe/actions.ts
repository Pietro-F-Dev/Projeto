"use server";

import { revalidatePath } from "next/cache";
import { toActionState, type ActionState } from "@/lib/action-state";
import { requireActor } from "@/lib/session";
import { createInvite, revokeInvite, type InviteRole } from "@bancada/backend/server/invites";
import { removeMember } from "@bancada/backend/server/team";

export async function createInviteAction(
  _: ActionState & { token?: string },
  form: FormData,
): Promise<ActionState & { token?: string }> {
  const actor = await requireActor();
  let token: string | undefined;
  const state = await toActionState(async () => {
    ({ token } = await createInvite(actor, form.get("role") as InviteRole));
    revalidatePath("/equipe");
  });
  return { ...state, token };
}

export async function revokeInviteAction(id: string): Promise<ActionState> {
  const actor = await requireActor();
  return toActionState(async () => {
    await revokeInvite(actor, id);
    revalidatePath("/equipe");
  });
}

export async function removeMemberAction(userId: string): Promise<ActionState> {
  const actor = await requireActor();
  return toActionState(async () => {
    await removeMember(actor, userId);
    revalidatePath("/equipe");
  });
}
