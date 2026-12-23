"use server";

import type { OrderStatus } from "@bancada/backend/domain/order-status";
import { findCustomers } from "@bancada/backend/server/customers";
import { searchOrders } from "@bancada/backend/server/order-search";
import {
  addNote,
  assignOrder,
  changeStatus,
  createOrder,
  saveDiagnosis,
} from "@bancada/backend/server/orders";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { toActionState, type ActionState } from "@/lib/action-state";
import { requireActor } from "@/lib/session";

const text = (form: FormData, name: string) => String(form.get(name) ?? "");

export async function findCustomersAction(query: string) {
  return findCustomers(await requireActor(), String(query));
}

export async function createOrderAction(_: ActionState, form: FormData): Promise<ActionState> {
  const actor = await requireActor();
  const customerId = text(form, "customerId");
  const warranty = text(form, "warrantyOfNumber");
  let number = 0;
  const state = await toActionState(async () => {
    ({ number } = await createOrder(actor, {
      requestId: text(form, "requestId"),
      customer: customerId
        ? { id: customerId }
        : { name: text(form, "customerName"), phone: text(form, "phone"), email: text(form, "email") },
      device: {
        type: text(form, "type"),
        brand: text(form, "brand"),
        model: text(form, "model"),
        serial: text(form, "serial"),
      },
      issue: text(form, "issue"),
      accessories: text(form, "accessories"),
      warrantyOfNumber: warranty ? Number(warranty) : undefined,
    }));
  });
  if (state.error) return state;
  revalidatePath("/painel");
  redirect(`/ordens/${number}`);
}

async function change(number: number, run: () => Promise<void>): Promise<ActionState> {
  const state = await toActionState(async () => {
    await run();
    return { savedAt: Date.now() };
  });
  // Também quando há erro: num conflito, a pessoa já recebe a versão atual sem recarregar.
  revalidatePath(`/ordens/${number}`);
  return state;
}

export async function changeStatusAction(number: number, _: ActionState, form: FormData) {
  const actor = await requireActor();
  return change(number, () =>
    changeStatus(actor, number, {
      to: text(form, "to") as OrderStatus,
      version: Number(form.get("version")),
      reason: text(form, "reason"),
    }),
  );
}

export async function assignOrderAction(number: number, _: ActionState, form: FormData) {
  const actor = await requireActor();
  return change(number, () =>
    assignOrder(actor, number, {
      userId: text(form, "assignee") || null,
      version: Number(form.get("version")),
    }),
  );
}

export async function saveDiagnosisAction(number: number, _: ActionState, form: FormData) {
  const actor = await requireActor();
  return change(number, () =>
    saveDiagnosis(actor, number, {
      text: text(form, "diagnosis"),
      version: Number(form.get("version")),
    }),
  );
}

export async function addNoteAction(number: number, _: ActionState, form: FormData) {
  const actor = await requireActor();
  return change(number, () => addNote(actor, number, text(form, "note")));
}

export type SearchState = ActionState & { result?: Awaited<ReturnType<typeof searchOrders>> };

export async function searchOrdersAction(_: SearchState, form: FormData): Promise<SearchState> {
  const actor = await requireActor();
  const query = text(form, "query").trim();
  // Busca vazia volta para a lista normal.
  return query ? { result: await searchOrders(actor, { query }) } : {};
}
