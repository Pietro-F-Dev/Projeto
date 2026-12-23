"use client";

import type { OrderStatus } from "@bancada/backend/domain/order-status";
import { useState } from "react";
import { FormError } from "@/components/field";
import { TextAreaField } from "@/components/text-area-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useServerForm } from "@/lib/use-server-form";
import { addNoteAction, assignOrderAction, changeStatusAction, saveDiagnosisAction } from "../actions";

type OrderRef = { number: number; version: number };

const actionLabels: Partial<Record<OrderStatus, string>> = {
  EM_ANALISE: "Iniciar análise",
  PRONTO: "Marcar como pronto",
  DEVOLUCAO_PENDENTE: "Devolver sem conserto",
  ENTREGUE: "Registrar entrega",
  DEVOLVIDO: "Registrar devolução",
};

const questions: Partial<Record<OrderStatus, string>> = {
  ENTREGUE: "O cliente retirou o aparelho? A ordem será encerrada.",
  DEVOLVIDO: "O cliente retirou o aparelho sem conserto? A ordem será encerrada.",
};

export function StatusActions({ number, version, actions }: OrderRef & { actions: OrderStatus[] }) {
  const { state, disabled, formProps } = useServerForm(changeStatusAction.bind(null, number));
  const [askingReason, setAskingReason] = useState(false);
  // A etapa pode ter mudado por outra pessoa: o aviso continua, mesmo sem botões.
  if (actions.length === 0) return <FormError message={state.error} />;

  if (askingReason && actions.includes("DEVOLUCAO_PENDENTE"))
    return (
      <form {...formProps} className="grid max-w-xl gap-3">
        <input type="hidden" name="version" value={version} />
        <input type="hidden" name="to" value="DEVOLUCAO_PENDENTE" />
        <TextAreaField name="reason" label="Motivo da devolução" maxLength={500} required autoFocus />
        <FormError message={state.error} />
        <div className="flex gap-3">
          <Button type="submit" className="h-11 px-4 text-base" disabled={disabled}>
            Confirmar
          </Button>
          <Button type="button" variant="outline" className="h-11 px-4 text-base" onClick={() => setAskingReason(false)}>
            Cancelar
          </Button>
        </div>
      </form>
    );

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-3">
        {actions.map((to) =>
          to === "DEVOLUCAO_PENDENTE" ? (
            <Button key={to} type="button" variant="outline" className="h-11 px-4 text-base" onClick={() => setAskingReason(true)}>
              {actionLabels[to]}
            </Button>
          ) : (
            <form
              key={to}
              {...formProps}
              onSubmit={(event) => {
                if (questions[to] && !window.confirm(questions[to])) return event.preventDefault();
                formProps.onSubmit(event);
              }}
            >
              <input type="hidden" name="version" value={version} />
              <input type="hidden" name="to" value={to} />
              <Button type="submit" className="h-11 px-4 text-base" disabled={disabled}>
                {actionLabels[to]}
              </Button>
            </form>
          ),
        )}
      </div>
      <FormError message={state.error} />
    </div>
  );
}

export function AssignForm({
  number,
  version,
  assigneeId,
  people,
}: OrderRef & { assigneeId: string | null; people: { id: string; name: string }[] }) {
  const { state, disabled, formProps } = useServerForm(assignOrderAction.bind(null, number));
  return (
    <form {...formProps} className="grid gap-3">
      <input type="hidden" name="version" value={version} />
      <div className="grid gap-1.5">
        <Label htmlFor="assignee">Responsável</Label>
        <NativeSelect
          key={assigneeId}
          id="assignee"
          name="assignee"
          defaultValue={assigneeId ?? ""}
          className="w-full [&_select]:h-11 [&_select]:text-base"
        >
          <NativeSelectOption value="">Ninguém</NativeSelectOption>
          {people.map((person) => (
            <NativeSelectOption key={person.id} value={person.id}>
              {person.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <FormError message={state.error} />
      <Button type="submit" variant="outline" className="h-11 justify-self-start px-4" disabled={disabled}>
        Salvar responsável
      </Button>
    </form>
  );
}

export function DiagnosisForm({ number, version, diagnosis }: OrderRef & { diagnosis: string }) {
  const { state, pending, disabled, formProps } = useServerForm(saveDiagnosisAction.bind(null, number));
  // `base` é o texto salvo que a pessoa viu ao escrever. A página pode se atualizar no meio
  // (uma nota basta), e aí a versão nova não pode autorizar a troca de um texto que ela não viu.
  const [base, setBase] = useState(diagnosis);
  const [text, setText] = useState(diagnosis);
  const untouched = text === base || text.trim() === diagnosis;
  if (diagnosis !== base && untouched) {
    setBase(diagnosis);
    setText(diagnosis);
  }
  const changed = diagnosis !== base && !untouched;

  return (
    <form {...formProps} className="grid gap-3">
      <input type="hidden" name="version" value={version} />
      <TextAreaField
        name="diagnosis"
        label="Diagnóstico"
        value={text}
        onChange={(event) => setText(event.currentTarget.value)}
        readOnly={pending}
        maxLength={2000}
        required
      />
      {changed && (
        <div role="alert" className="grid gap-3 rounded-md bg-accent p-4 text-accent-foreground">
          <p className="font-medium">O diagnóstico mudou enquanto você escrevia. O texto atual é:</p>
          <p className="whitespace-pre-wrap wrap-anywhere">{diagnosis}</p>
          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="outline" className="h-11 px-4" onClick={() => setBase(diagnosis)}>
              Continuar com o meu
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 px-4"
              onClick={() => {
                setBase(diagnosis);
                setText(diagnosis);
              }}
            >
              Usar o texto atual
            </Button>
          </div>
        </div>
      )}
      <FormError message={state.error} />
      <Button
        type="submit"
        variant="outline"
        className="h-11 justify-self-start px-4"
        disabled={disabled || changed}
      >
        Salvar diagnóstico
      </Button>
    </form>
  );
}

export function NoteForm({ number }: { number: number }) {
  const { state, disabled, formProps } = useServerForm(addNoteAction.bind(null, number));
  return (
    <form {...formProps} className="grid gap-3">
      <TextAreaField key={state.savedAt} name="note" label="Nova nota" rows={2} maxLength={2000} required />
      <FormError message={state.error} />
      <Button type="submit" variant="outline" className="h-11 justify-self-start px-4" disabled={disabled}>
        Adicionar nota
      </Button>
    </form>
  );
}
