"use server";

import { importContracts, previewImport, type ImportPreview } from "@vigente/backend/server/import";
import { revalidatePath } from "next/cache";
import { toActionState } from "@/lib/action-state";
import { requireActor } from "@/lib/session";

export async function previewImportAction(text: string): Promise<{ error?: string; preview?: ImportPreview }> {
  const actor = await requireActor();
  let preview: ImportPreview | undefined;
  const { error } = await toActionState(async () => {
    preview = await previewImport(actor, String(text));
  });
  return { error, preview };
}

export async function importContractsAction(text: string): Promise<{ error?: string; created?: number }> {
  const actor = await requireActor();
  let created: number | undefined;
  const { error } = await toActionState(async () => {
    ({ created } = await importContracts(actor, String(text)));
    revalidatePath("/", "layout");
  });
  return { error, created };
}
