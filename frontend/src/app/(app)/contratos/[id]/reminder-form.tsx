"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Field, FormError } from "@/components/field";
import { SelectField } from "@/components/select-field";
import { Button } from "@/components/ui/button";
import { useServerForm } from "@/lib/use-server-form";
import { addReminderAction } from "../reminder-actions";

type Props = { contractId: string; people: { id: string; name: string }[]; me: string; today: string; suggested: string };

export function ReminderForm({ contractId, people, me, today, suggested }: Props) {
  const { state, disabled, formProps } = useServerForm(addReminderAction.bind(null, contractId), () => "Lembrete guardado.");
  // Guardar fecha o formulário. Um erro o mantém aberto, com o texto.
  const [open, setOpen] = useState<{ savedAt?: number } | null>(null);

  if (!open || open.savedAt !== state.savedAt)
    return (
      <Button type="button" variant="outline" className="h-11 justify-self-start px-4 text-base" disabled={disabled} onClick={() => setOpen({ savedAt: state.savedAt })}>
        <Plus aria-hidden="true" />
        Novo lembrete
      </Button>
    );
  return (
    <form {...formProps} className="grid gap-4 rounded-lg bg-secondary p-4">
      <Field name="reminder" label="O que lembrar" placeholder="Ligar para o fornecedor" maxLength={200} required autoFocus />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="reminderDate" label="Dia" type="date" min={today} defaultValue={suggested} required />
        <SelectField name="assigneeId" label="Para quem" defaultValue={me}>
          {[...people.map(({ id, name }) => [id, name]), ["", "Toda a equipe"]]}
        </SelectField>
      </div>
      <FormError message={state.error} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" className="h-11 px-5 text-base" disabled={disabled}>Guardar lembrete</Button>
        <Button type="button" variant="outline" className="h-11 px-5 text-base" onClick={() => setOpen(null)}>Cancelar</Button>
      </div>
    </form>
  );
}
