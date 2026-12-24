"use server";

import type { AdjustRule } from "@vigente/backend/domain/adjustment";
import type { Billing, Category, DecisionAction } from "@vigente/backend/domain/contract";
import {
  addNote,
  createContract,
  decideContract,
  updateContract,
  type ContractInput,
} from "@vigente/backend/server/contracts";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { toActionState, type ActionState } from "@/lib/action-state";
import { FLASH_COOKIE, type Flash } from "@/lib/flash";
import { requireWriter } from "@/lib/writer";

const flash = async (code: Flash) =>
  (await cookies()).set(FLASH_COOKIE, code, { maxAge: 60, path: "/", sameSite: "lax" });

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

function readContract(form: FormData): ContractInput {
  const notice = text(form, "noticeDays").trim();
  return {
    title: text(form, "title"),
    supplier: text(form, "supplier"),
    category: text(form, "category") as Category,
    amount: text(form, "amount"),
    billing: text(form, "billing") as Billing,
    adjustBy: text(form, "adjustBy") as AdjustRule | "",
    adjustPercent: text(form, "adjustPercent"),
    startsOn: text(form, "startsOn"),
    endsOn: text(form, "endsOn"),
    noticeDays: notice ? Number(notice) : NaN,
    autoRenews: form.get("autoRenews") === "1",
    ownerId: text(form, "ownerId"),
    documentUrl: text(form, "documentUrl"),
    notes: text(form, "notes"),
  };
}

export async function createContractAction(_: ActionState, form: FormData): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  let id = "";
  const state = await toActionState(async () => {
    ({ id } = await createContract(actor, text(form, "requestId"), readContract(form)));
  });
  if (state.error) return state;
  revalidatePath("/", "layout");
  await flash("cadastrado");
  redirect(`/contratos/${id}`);
}

export async function updateContractAction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  const state = await toActionState(() =>
    updateContract(actor, id, Number(form.get("version")), readContract(form)),
  );
  // Também quando há erro: num conflito, a tela precisa saber da versão nova.
  revalidatePath("/", "layout");
  if (state.error) return state;
  await flash("alterado");
  redirect(`/contratos/${id}`);
}

export async function decideAction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  const state = await toActionState(async () => {
    await decideContract(actor, id, {
      action: text(form, "action") as DecisionAction,
      version: Number(form.get("version")),
      reason: text(form, "reason"),
      endsOn: text(form, "newEnd"),
      amount: text(form, "newAmount"),
      proposed: text(form, "proposed"),
    });
    return { savedAt: Date.now() };
  });
  revalidatePath("/", "layout");
  return state;
}

export async function addNoteAction(id: string, _: ActionState, form: FormData): Promise<ActionState> {
  const { actor, refused } = await requireWriter();
  if (refused) return refused;
  const state = await toActionState(async () => {
    await addNote(actor, id, text(form, "note"));
    return { savedAt: Date.now() };
  });
  revalidatePath("/", "layout");
  return state;
}
