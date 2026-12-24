"use server";

import { createCalendarLink, revokeCalendarLink } from "@vigente/backend/server/calendar";
import { revalidatePath } from "next/cache";
import { toActionState, type ActionState } from "@/lib/action-state";
import { requireWriter } from "@/lib/writer";

type LinkState = ActionState & { token?: string };

export async function createCalendarLinkAction(): Promise<LinkState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  let token: string | undefined;
  const state = await toActionState(async () => {
    ({ token } = await createCalendarLink(actor));
    revalidatePath("/agenda/conectar");
  });
  return { ...state, token };
}

export async function revokeCalendarLinkAction(): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  return toActionState(async () => {
    await revokeCalendarLink(actor);
    revalidatePath("/agenda/conectar");
  });
}
