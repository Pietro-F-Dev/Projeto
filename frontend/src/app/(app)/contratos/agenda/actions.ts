"use server";

import { createCalendarLink, revokeCalendarLink } from "@vigente/backend/server/calendar";
import { revalidatePath } from "next/cache";
import { toActionState, type ActionState } from "@/lib/action-state";
import { requireActor } from "@/lib/session";

type LinkState = ActionState & { token?: string };

export async function createCalendarLinkAction(): Promise<LinkState> {
  const actor = await requireActor();
  let token: string | undefined;
  const state = await toActionState(async () => {
    ({ token } = await createCalendarLink(actor));
    revalidatePath("/contratos/agenda");
  });
  return { ...state, token };
}

export async function revokeCalendarLinkAction(): Promise<ActionState> {
  const actor = await requireActor();
  return toActionState(async () => {
    await revokeCalendarLink(actor);
    revalidatePath("/contratos/agenda");
  });
}
