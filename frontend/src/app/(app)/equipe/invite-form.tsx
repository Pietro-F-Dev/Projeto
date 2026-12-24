"use client";

import { useActionState } from "react";
import { CopyLink } from "@/components/copy-link";
import { FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { roleLabels } from "@vigente/backend/domain/labels";
import { createInviteAction } from "./actions";

export function InviteForm() {
  const [state, action, pending] = useActionState(createInviteAction, {});
  return (
    <div className="grid grid-cols-1 gap-5 rounded-xl bg-card p-5">
      <form action={action} className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1.5">
          <Label htmlFor="role">Papel</Label>
          <NativeSelect id="role" name="role" defaultValue="GESTOR" className="[&_select]:h-11 [&_select]:text-base">
            <NativeSelectOption value="GESTOR">{roleLabels.GESTOR}: cadastra e decide</NativeSelectOption>
            <NativeSelectOption value="LEITOR">{roleLabels.LEITOR}: consulta, sem ver valores</NativeSelectOption>
          </NativeSelect>
        </div>
        <Button type="submit" className="h-11 px-5 text-base" disabled={pending}>
          {pending ? "Criando convite…" : "Criar convite"}
        </Button>
      </form>
      <FormError message={state.error} />
      {state.token && <CopyLink key={state.token} label="Link do convite" path={`/convite/${state.token}`} />}
    </div>
  );
}
