"use client";

import { useActionState } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { CopyLink } from "@/components/copy-link";
import { FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import { createCalendarLinkAction, revokeCalendarLinkAction } from "./actions";

export function CalendarLinkForm({ active }: { active: boolean }) {
  const [state, action, pending] = useActionState(createCalendarLinkAction, {});
  return (
    <div className="grid grid-cols-1 gap-4">
      {active && !state.token && <p className="font-medium">Seu link está ativo. Se você o perdeu, crie outro: o atual deixa de funcionar.</p>}
      {active && state.token && <CopyLink key={state.token} label="Link da agenda" path={`/agenda/${state.token}.ics`} />}
      <div className="flex flex-wrap items-start gap-3">
        <form action={action}>
          <Button type="submit" variant={active ? "outline" : "default"} className="h-11 px-5 text-base" disabled={pending}>
            {pending ? "Criando link…" : active ? "Criar outro link" : "Criar link"}
          </Button>
        </form>
        {active && (
          <ConfirmButton
            action={revokeCalendarLinkAction}
            question="Desativar o link? As agendas que o usam param de receber os prazos."
            label="Desativar link"
            description="Desativar link"
          />
        )}
      </div>
      <FormError message={state.error} />
    </div>
  );
}
