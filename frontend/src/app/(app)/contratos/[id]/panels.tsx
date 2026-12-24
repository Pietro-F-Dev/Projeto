"use client";

import type { DecisionAction, Situation } from "@vigente/backend/domain/contract";
import { formatMoney, parseMoney } from "@vigente/backend/domain/money";
import { formatPlainDate } from "@vigente/backend/domain/dates";
import { ChevronRight, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Field, FormError } from "@/components/field";
import { TextAreaField } from "@/components/text-area-field";
import { Button } from "@/components/ui/button";
import { useServerForm } from "@/lib/use-server-form";
import { eventLooks } from "@/lib/events";
import { cn } from "@/lib/utils";
import { addNoteAction, decideAction } from "../actions";

/** O mesmo ícone e a mesma cor que a decisão terá no histórico. */
const looks = {
  RENOVAR: eventLooks.RENOVADO,
  RENEGOCIAR: eventLooks.RENEGOCIACAO,
  ENCERRAR: eventLooks.ENCERRAMENTO,
  REABRIR: eventLooks.REABERTO,
  DESFAZER_RENOVACAO: eventLooks.REABERTO,
};

const labels: Record<DecisionAction, { button: string; confirm: string; reason: string; done: string }> = {
  RENOVAR: { button: "Renovar", confirm: "Confirmar renovação", reason: "Comentário, visível para toda a equipe (opcional)", done: "Renovação registrada." },
  RENEGOCIAR: { button: "Renegociar", confirm: "Marcar renegociação", reason: "O que vai ser negociado, visível para toda a equipe (opcional)", done: "Renegociação registrada." },
  ENCERRAR: { button: "Encerrar", confirm: "Confirmar encerramento", reason: "Motivo do encerramento, visível para toda a equipe", done: "Encerramento registrado." },
  REABRIR: { button: "Desfazer encerramento", confirm: "Confirmar", reason: "Comentário (opcional)", done: "O contrato voltou a valer." },
  DESFAZER_RENOVACAO: { button: "Desfazer renovação", confirm: "Confirmar", reason: "Comentário (opcional)", done: "O período anterior voltou." },
};

const effects = (nextEnd: string): Record<DecisionAction, string> => ({
  RENOVAR: `Abre um novo período, até ${formatPlainDate(nextEnd)}`,
  RENEGOCIAR: "Mostra à equipe que o valor está em conversa",
  ENCERRAR: "Registra que ele termina no fim do período",
  REABRIR: "O contrato volta a pedir decisão",
  DESFAZER_RENOVACAO: "Volta ao período anterior",
});

type Props = {
  id: string;
  version: number;
  situation: Situation;
  /** O que acontece se ninguém decidir. */
  consequence: string;
  actions: DecisionAction[];
  nextEnd: string;
  amount: string;
  billingLabel: string;
  /** Valor previsto pela regra de reajuste, em centavos. */
  expectedCents: number | null;
  /** Aviso a mostrar antes de encerrar, quando há risco. */
  closingRisk?: string;
};

export function DecisionPanel({ id, version, situation, consequence, actions, nextEnd, amount, billingLabel, expectedCents, closingRisk }: Props) {
  const { state, disabled, formProps } = useServerForm(decideAction.bind(null, id), (form) => labels[form.get("action") as DecisionAction].done);
  // Depois de decidir, a faixa mostra o resultado. No celular ela costuma estar fora da tela.
  useEffect(() => {
    if (!state.savedAt) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelector("main .full-bleed")?.scrollIntoView({ block: "nearest", behavior: still ? "instant" : "smooth" });
  }, [state.savedAt]);
  // Uma gravação nova fecha o formulário. Um erro o mantém aberto, com o texto.
  // Guarda também o que a pessoa viu ao abrir: decidir sobre dados que mudaram exige um novo olhar.
  const seen = { version, nextEnd, amount, expectedCents, savedAt: state.savedAt };
  const [open, setOpen] = useState<({ action: DecisionAction } & typeof seen) | null>(null);
  const [asked, setAsked] = useState("");
  const action = open && open.savedAt === state.savedAt && actions.includes(open.action) ? open.action : null;

  if (!open || !action)
    return (
      <section className="grid grid-cols-1 gap-5 rounded-xl bg-card p-5 sm:p-6">
        <div className="grid gap-1">
          <h2 className="text-lg font-semibold">
            {situation === "ENCERRANDO" || situation === "ENCERRADO" ? "Decisão tomada: encerrar" : "O que fazer com este contrato?"}
          </h2>
          <p className="text-muted-foreground">{consequence}</p>
        </div>
        <ul className="grid gap-2.5">
          {actions.map((option) => {
            const { icon: Icon, color } = looks[option];
            return (
              <li key={option}>
                <button
                  type="button"
                  aria-label={labels[option].button}
                  aria-describedby={`efeito-${option}`}
                  disabled={disabled}
                  onClick={() => {
                    setAsked("");
                    setOpen({ action: option, ...seen });
                  }}
                  className="group/choice flex w-full items-center gap-4 rounded-lg border bg-card p-3.5 text-left transition-colors outline-none hover:border-ring hover:bg-secondary/60 focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-60"
                >
                  <span aria-hidden="true" className={cn("grid size-11 shrink-0 place-items-center rounded-lg", color)}>
                    <Icon className="size-5" />
                  </span>
                  <span className="grid min-w-0 flex-1">
                    <span className="font-semibold">{labels[option].button}</span>
                    <span id={`efeito-${option}`} className="text-sm text-muted-foreground">{effects(nextEnd)[option]}</span>
                  </span>
                  <ChevronRight aria-hidden="true" className="size-5 shrink-0 text-muted-foreground transition-transform group-hover/choice:translate-x-1 motion-reduce:transition-none" />
                </button>
              </li>
            );
          })}
        </ul>
        <FormError message={state.error} />
      </section>
    );

  const outdated = open.version !== version;
  return (
    <form {...formProps} className="month-in grid grid-cols-1 gap-4 rounded-xl bg-card p-5 sm:p-6">
      <h2 className="text-lg font-semibold">{labels[action].button}</h2>
      <input type="hidden" name="action" value={action} />
      <input type="hidden" name="version" value={open.version} />
      {action === "RENOVAR" && (
        <div key={open.version} className="grid gap-4 sm:grid-cols-2">
          <Field name="newEnd" label="Novo fim" type="date" defaultValue={open.nextEnd} required />
          <Field name="newAmount" label={`Novo valor ${billingLabel}`} inputMode="decimal" defaultValue={open.amount} maxLength={20} />
          <div className="sm:col-span-2">
            <Field
              name="proposed"
              label={`Quanto o fornecedor pediu ${billingLabel} (opcional)`}
              inputMode="decimal"
              maxLength={20}
              onChange={(event) => setAsked(event.currentTarget.value)}
              hint="Se você combinou menos, a diferença entra em Economia obtida."
            />
          </div>
          {open.expectedCents !== null && (
            <p role="status" className="rounded-md bg-accent p-4 text-accent-foreground sm:col-span-2">
              {expectedText(open.expectedCents, parseMoney(asked), billingLabel)}
            </p>
          )}
        </div>
      )}
      <TextAreaField name="reason" label={labels[action].reason} rows={2} maxLength={500} required={action === "ENCERRAR"} />
      {action === "ENCERRAR" && closingRisk && (
        <p className="rounded-md bg-accent p-4 text-accent-foreground">{closingRisk}</p>
      )}
      {outdated ? (
        <div role="alert" className="grid justify-items-start gap-3 rounded-md bg-accent p-4 text-accent-foreground">
          <p>O contrato mudou desde que você abriu este formulário. Confira os dados atuais antes de confirmar.</p>
          <Button type="button" variant="outline" className="h-11 px-4 text-base" onClick={() => setOpen({ ...open, ...seen })}>
            Usar os dados atuais
          </Button>
        </div>
      ) : (
        <FormError message={state.error} />
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" className="h-11 px-5 text-base" disabled={disabled || outdated}>
          {labels[action].confirm}
        </Button>
        <Button type="button" variant="outline" className="h-11 px-5 text-base" onClick={() => setOpen(null)}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}

function expectedText(expected: number, asked: number | null, billingLabel: string): string {
  const base = `Com o reajuste previsto, o valor seria ${formatMoney(expected)} ${billingLabel}.`;
  if (!asked) return base;
  const extra = asked - expected;
  if (extra === 0) return `${base} O pedido é igual.`;
  return `${base} O pedido está ${formatMoney(Math.abs(extra))} ${billingLabel} ${extra > 0 ? "acima" : "abaixo"} do reajuste previsto.`;
}

export function NoteForm({ id }: { id: string }) {
  const { state, disabled, formProps } = useServerForm(addNoteAction.bind(null, id), () => "Nota guardada.");
  // Guardar fecha o formulário. Um erro o mantém aberto, com o texto.
  const [open, setOpen] = useState<{ savedAt?: number } | null>(null);
  if (!open || open.savedAt !== state.savedAt)
    return (
      <Button type="button" variant="outline" className="h-11 justify-self-start px-4 text-base" disabled={disabled} onClick={() => setOpen({ savedAt: state.savedAt })}>
        <Plus aria-hidden="true" />
        Nova nota
      </Button>
    );
  return (
    <form {...formProps} className="grid gap-3">
      <TextAreaField name="note" label="Nova nota, visível para toda a equipe" rows={2} maxLength={2000} required autoFocus />
      <FormError message={state.error} />
      <Button type="submit" variant="outline" className="h-11 justify-self-start px-4 text-base" disabled={disabled}>
        Adicionar nota
      </Button>
    </form>
  );
}
