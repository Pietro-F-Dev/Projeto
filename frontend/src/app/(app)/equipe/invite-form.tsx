"use client";

import { useActionState, useState } from "react";
import { FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { roleLabels } from "@vigente/backend/domain/labels";
import { createInviteAction } from "./actions";

export function InviteForm() {
  const [state, action, pending] = useActionState(createInviteAction, {});
  return (
    <div className="grid grid-cols-1 gap-5 rounded-lg border bg-card p-5">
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
      {state.token && <InviteLink key={state.token} token={state.token} />}
    </div>
  );
}

function InviteLink({ token }: { token: string }) {
  const [message, setMessage] = useState("");
  // Só aparece depois de um clique, então o navegador já existe aqui.
  const link = `${window.location.origin}/convite/${token}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setMessage("Link copiado.");
    } catch {
      setMessage("Não foi possível copiar. Selecione o link e copie manualmente.");
    }
  }

  return (
    <div className="grid grid-cols-1 gap-2 rounded-md bg-accent p-4 text-accent-foreground">
      <Label htmlFor="invite-link">Link do convite</Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id="invite-link"
          readOnly
          value={link}
          onFocus={(event) => event.currentTarget.select()}
          className="h-11 min-w-0 flex-1 basis-56 bg-card text-base"
        />
        <Button type="button" variant="outline" className="h-11 px-4 text-base" onClick={copy}>
          Copiar link
        </Button>
      </div>
      <p className="text-sm">Guarde este link agora. Ele não será mostrado de novo.</p>
      <p role="status" className="text-sm font-medium empty:hidden">
        {message}
      </p>
    </div>
  );
}
