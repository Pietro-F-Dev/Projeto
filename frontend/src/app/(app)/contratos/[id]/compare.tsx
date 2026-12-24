"use client";

import { billings, type Billing } from "@vigente/backend/domain/contract";
import { formatMoney } from "@vigente/backend/domain/money";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Field, FormError } from "@/components/field";
import { SelectField } from "@/components/select-field";
import { Button } from "@/components/ui/button";
import { useServerForm } from "@/lib/use-server-form";
import { cn } from "@/lib/utils";
import { addQuoteAction, deleteQuoteAction } from "../quote-actions";

export type CompareRow = {
  /** null: continuar com o fornecedor de hoje. */
  id: string | null;
  name: string;
  detail: string;
  notes: string | null;
  yearCents: number;
  savedCents: number | null;
};

export function CompareList({ rows }: { rows: CompareRow[] }) {
  const max = Math.max(1, ...rows.map((row) => row.yearCents));
  return (
    <ul aria-label="Custo em um ano" className="grid grid-cols-1 divide-y">
      {rows.map((row) => (
        <Row key={row.id ?? "atual"} row={row} width={(row.yearCents / max) * 100} />
      ))}
    </ul>
  );
}

function Row({ row: { id, name, detail, notes, yearCents, savedCents }, width }: { row: CompareRow; width: number }) {
  const current = id === null;
  const saves = savedCents !== null && savedCents > 0;
  return (
    <li className="grid grid-cols-1 gap-2 py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5">
        <p className="min-w-0 font-medium wrap-anywhere">{name}</p>
        <p className="font-semibold tabular-nums">{formatMoney(yearCents)} por ano</p>
      </div>
      <span aria-hidden="true" className="h-2.5 overflow-hidden rounded-r bg-foreground/12">
        <span
          className={cn("bar-grow-x block h-full origin-left rounded-r", current ? "bg-foreground/45" : saves ? "bg-primary" : "bg-highlight")}
          style={{ width: `${width}%` }}
        />
      </span>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-0.5 text-sm">
        <p className="text-muted-foreground">{detail}</p>
        {!current && savedCents !== null && (
          <p className={cn("font-medium", saves && "text-primary")}>
            {savedCents === 0
              ? "Mesmo custo"
              : `${saves ? "Economiza" : "Custa"} ${formatMoney(Math.abs(savedCents))}${saves ? "" : " a mais"} por ano`}
          </p>
        )}
      </div>
      {id !== null && <QuoteFooter id={id} name={name} notes={notes} />}
    </li>
  );
}

function QuoteFooter({ id, name, notes }: { id: string; name: string; notes: string | null }) {
  const { state, disabled, formProps } = useServerForm(deleteQuoteAction.bind(null, id), () => "Proposta excluída.");
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="grid grid-cols-1 gap-2">
      <div className="flex items-start justify-between gap-4">
        <p className="min-w-0 text-sm whitespace-pre-wrap wrap-anywhere">{notes}</p>
        {!confirming && (
          <Button type="button" variant="ghost" aria-label={`Excluir proposta de ${name}`} className="-my-2 -mr-2 size-11 text-muted-foreground" onClick={() => setConfirming(true)}>
            <Trash2 aria-hidden="true" className="size-4.5" />
          </Button>
        )}
      </div>
      {confirming && (
        <form {...formProps} className="flex flex-wrap gap-2">
          <Button type="submit" variant="destructive" autoFocus className="h-11 px-4 text-base" disabled={disabled}>Confirmar exclusão</Button>
          <Button type="button" variant="outline" className="h-11 px-4 text-base" onClick={() => setConfirming(false)}>Cancelar</Button>
        </form>
      )}
      <FormError message={state.error} />
    </div>
  );
}

export function QuoteForm({ contractId, billing }: { contractId: string; billing: Billing }) {
  const { state, disabled, formProps } = useServerForm(addQuoteAction.bind(null, contractId), () => "Proposta guardada.");
  // Guardar fecha o formulário. Um erro o mantém aberto, com o texto.
  const [open, setOpen] = useState<{ savedAt?: number } | null>(null);

  if (!open || open.savedAt !== state.savedAt)
    return (
      <Button type="button" variant="outline" className="h-11 justify-self-start px-4 text-base" disabled={disabled} onClick={() => setOpen({ savedAt: state.savedAt })}>
        <Plus aria-hidden="true" />
        Nova proposta
      </Button>
    );
  return (
    <form {...formProps} className="grid gap-4 rounded-lg bg-secondary p-4">
      <Field name="quoteSupplier" label="Quem fez a proposta" maxLength={100} required autoFocus />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="quoteAmount" label="Valor da proposta" inputMode="decimal" placeholder="1.250,00" maxLength={20} required />
        <SelectField name="quoteBilling" label="Cobrança da proposta" defaultValue={billing}>
          {billings.map((option) => [option, option === "MENSAL" ? "Por mês" : "Por ano"])}
        </SelectField>
      </div>
      <Field name="quoteNotes" label="O que está incluído (opcional)" maxLength={300} />
      <FormError message={state.error} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" className="h-11 px-5 text-base" disabled={disabled}>Guardar proposta</Button>
        <Button type="button" variant="outline" className="h-11 px-5 text-base" onClick={() => setOpen(null)}>Cancelar</Button>
      </div>
    </form>
  );
}
