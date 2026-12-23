"use client";

import type { DecisionAction } from "@vigente/backend/domain/contract";
import { useState } from "react";
import { Field, FormError } from "@/components/field";
import { TextAreaField } from "@/components/text-area-field";
import { Button } from "@/components/ui/button";
import { useServerForm } from "@/lib/use-server-form";
import { addNoteAction, decideAction } from "../actions";

const labels: Record<DecisionAction, { button: string; confirm: string; reason: string }> = {
  RENOVAR: { button: "Renovar", confirm: "Confirmar renovação", reason: "Comentário (opcional)" },
  RENEGOCIAR: { button: "Renegociar", confirm: "Marcar renegociação", reason: "O que vai ser negociado (opcional)" },
  ENCERRAR: { button: "Encerrar", confirm: "Confirmar encerramento", reason: "Motivo do encerramento" },
  REABRIR: { button: "Desfazer encerramento", confirm: "Confirmar", reason: "Comentário (opcional)" },
};

type Props = {
  id: string;
  version: number;
  actions: DecisionAction[];
  nextEnd: string;
  amount: string;
  billingLabel: string;
};

export function DecisionPanel({ id, version, actions, nextEnd, amount, billingLabel }: Props) {
  const { state, disabled, formProps } = useServerForm(decideAction.bind(null, id));
  // Uma gravação nova fecha o formulário. Um erro o mantém aberto, com o texto.
  const [open, setOpen] = useState<{ action: DecisionAction; savedAt?: number } | null>(null);
  const action = open && open.savedAt === state.savedAt && actions.includes(open.action) ? open.action : null;

  if (!action)
    return (
      <div className="grid gap-3">
        <div className="flex flex-wrap gap-3">
          {actions.map((option) => (
            <Button
              key={option}
              type="button"
              variant={option === "RENOVAR" ? "default" : "outline"}
              className="h-11 px-5 text-base"
              disabled={disabled}
              onClick={() => setOpen({ action: option, savedAt: state.savedAt })}
            >
              {labels[option].button}
            </Button>
          ))}
        </div>
        <FormError message={state.error} />
      </div>
    );

  return (
    <form {...formProps} className="grid max-w-xl grid-cols-1 gap-4 rounded-md border bg-card p-5">
      <h2 className="text-xl font-bold">{labels[action].button}</h2>
      <input type="hidden" name="action" value={action} />
      <input type="hidden" name="version" value={version} />
      {action === "RENOVAR" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="newEnd" label="Novo fim" type="date" defaultValue={nextEnd} required />
          <Field name="newAmount" label={`Novo valor ${billingLabel}`} inputMode="decimal" defaultValue={amount} maxLength={20} />
        </div>
      )}
      <TextAreaField name="reason" label={labels[action].reason} rows={2} maxLength={500} required={action === "ENCERRAR"} />
      <FormError message={state.error} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" className="h-11 px-5 text-base" disabled={disabled}>
          {labels[action].confirm}
        </Button>
        <Button type="button" variant="outline" className="h-11 px-5 text-base" onClick={() => setOpen(null)}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

export function NoteForm({ id }: { id: string }) {
  const { state, disabled, formProps } = useServerForm(addNoteAction.bind(null, id));
  return (
    <form {...formProps} className="grid gap-3">
      <TextAreaField key={state.savedAt} name="note" label="Nova nota" rows={2} maxLength={2000} required />
      <FormError message={state.error} />
      <Button type="submit" variant="outline" className="h-11 justify-self-start px-4 text-base" disabled={disabled}>
        Adicionar nota
      </Button>
    </form>
  );
}
