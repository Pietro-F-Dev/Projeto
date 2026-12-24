"use client";

import { adjustLabels, adjustRules, type AdjustRule } from "@vigente/backend/domain/adjustment";
import { billings, categories, decideBy, type Billing, type Category } from "@vigente/backend/domain/contract";
import { formatPlainDate, parsePlainDate, todayInSaoPaulo, type PlainDate } from "@vigente/backend/domain/dates";
import { categoryLabels } from "@vigente/backend/domain/labels";
import { useState } from "react";
import { ContractLine } from "@/components/contract-line";
import { Field, FormError } from "@/components/field";
import { SelectField } from "@/components/select-field";
import { TextAreaField } from "@/components/text-area-field";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/action-state";
import { useServerForm } from "@/lib/use-server-form";
import { createContractAction, updateContractAction } from "./actions";

export type ContractValues = {
  title: string;
  supplier: string;
  category: Category;
  amount: string;
  billing: Billing;
  adjustBy: AdjustRule | "";
  adjustPercent: string;
  startsOn: string;
  endsOn: string;
  noticeDays: number;
  autoRenews: boolean;
  ownerId: string;
  documentUrl: string;
  notes: string;
};

type Props = {
  people: { id: string; name: string }[];
  /** Presente ao editar. */
  contract?: { id: string; version: number; lastChange: string; values: ContractValues };
};

const newRequestId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, "0")).join("");

export function ContractForm(props: Props) {
  // Mudar a chave recomeça o formulário com os dados atuais.
  const [round, setRound] = useState(0);
  return <Form key={round} {...props} onRestart={() => setRound(round + 1)} />;
}

function Form({ people, contract, onRestart }: Props & { onRestart: () => void }) {
  const [requestId] = useState(newRequestId);
  // A versão que a pessoa viu ao abrir. A página pode se atualizar, mas isso não autoriza
  // gravar por cima de uma mudança que ela não viu.
  const [seenVersion, setSeenVersion] = useState(contract?.version);
  const { state, pending, disabled, formProps } = useServerForm((previous: ActionState, form) => {
    if (!contract) {
      form.set("requestId", requestId);
      return createContractAction(previous, form);
    }
    form.set("version", String(seenVersion));
    return updateContractAction(contract.id, previous, form);
  });
  const outdated = contract !== undefined && contract.version !== seenVersion;

  // Congelados: a página se atualiza sozinha, e os campos não podem misturar dois momentos.
  const [values] = useState(contract?.values);
  const [startsOn, setStartsOn] = useState(values?.startsOn ?? "");
  const [endsOn, setEndsOn] = useState(values?.endsOn ?? "");
  const [notice, setNotice] = useState(String(values?.noticeDays ?? 30));
  const [adjustBy, setAdjustBy] = useState<string>(values?.adjustBy ?? "");
  const end = parsePlainDate(endsOn);
  const limit = end && /^\d{1,3}$/.test(notice) ? decideBy(end, Number(notice)) : null;

  return (
    <form {...formProps} className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1.8fr_1fr]">
      <div className="grid min-w-0 grid-cols-1 gap-6">
      <Section title="Contrato">
        <Field name="title" label="Nome do contrato" placeholder="Aluguel da loja" defaultValue={values?.title} maxLength={100} required />
        <Field name="supplier" label="Fornecedor" defaultValue={values?.supplier} maxLength={100} required />
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField name="category" label="Categoria" defaultValue={values?.category}>
            {categories.map((category) => [category, categoryLabels[category]])}
          </SelectField>
          <SelectField name="ownerId" label="Responsável" defaultValue={values?.ownerId}>
            {[["", "Ninguém"], ...people.map((person) => [person.id, person.name])]}
          </SelectField>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="amount" label="Valor em reais (opcional)" inputMode="decimal" placeholder="1.250,00" defaultValue={values?.amount} maxLength={20} />
          <SelectField name="billing" label="Cobrança" defaultValue={values?.billing}>
            {billings.map((billing) => [billing, billing === "MENSAL" ? "Por mês" : "Por ano"])}
          </SelectField>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField name="adjustBy" label="Reajuste na renovação" defaultValue={adjustBy} onChange={setAdjustBy}>
            {[["", "Não sei ou não tem"], ...adjustRules.map((rule) => [rule, adjustLabels[rule]])]}
          </SelectField>
          {adjustBy === "FIXO" && (
            <Field name="adjustPercent" label="Percentual do reajuste" inputMode="decimal" placeholder="5,5" defaultValue={values?.adjustPercent} maxLength={7} required />
          )}
        </div>
      </Section>

      <Section title="Prazos">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field name="startsOn" label="Início" type="date" value={startsOn} onChange={(event) => setStartsOn(event.currentTarget.value)} required />
          <Field name="endsOn" label="Fim" type="date" value={endsOn} onChange={(event) => setEndsOn(event.currentTarget.value)} required />
        </div>
        <Field
          name="noticeDays"
          label="Dias de aviso"
          type="number"
          inputMode="numeric"
          min={0}
          max={365}
          value={notice}
          onChange={(event) => setNotice(event.currentTarget.value)}
          hint="Com quantos dias de antecedência o contrato pede que você avise."
          required
        />
        <label className="flex min-h-11 items-center gap-3">
          <input type="checkbox" name="autoRenews" value="1" defaultChecked={values?.autoRenews ?? true} className="size-5 shrink-0 accent-primary" />
          Renova sozinho se ninguém avisar
        </label>
        <p role="status" className="rounded-md bg-accent p-4 text-accent-foreground">
          {limit ? (
            <>
              Data limite para decidir: <strong className="text-lg">{formatPlainDate(limit)}</strong>
            </>
          ) : (
            "Preencha o fim e os dias de aviso para ver a data limite."
          )}
        </p>
      </Section>

      <Section title="Documento e observações">
        <Field
          name="documentUrl"
          label="Link do documento (opcional)"
          type="url"
          placeholder="https://"
          defaultValue={values?.documentUrl}
          maxLength={500}
          hint="Onde o contrato está guardado, como no Google Drive. O leitor não vê este link."
        />
        <TextAreaField name="notes" label="Observações, visíveis para toda a equipe (opcional)" defaultValue={values?.notes} maxLength={2000} />
      </Section>

      <div className="grid gap-3">
        {outdated ? (
          <div role="alert" className="grid gap-3 rounded-md bg-accent p-4 text-accent-foreground">
            <p>
              <strong>Outra pessoa alterou este contrato enquanto você editava.</strong> Última mudança:{" "}
              {contract.lastChange}
            </p>
            <div className="flex flex-wrap gap-3">
              <Button type="button" variant="outline" className="h-11 px-4 text-base" onClick={() => setSeenVersion(contract.version)}>
                Continuar com o meu
              </Button>
              <Button type="button" variant="outline" className="h-11 px-4 text-base" onClick={onRestart}>
                Descartar e ver o atual
              </Button>
            </div>
          </div>
        ) : (
          <FormError message={state.error} />
        )}
        <Button type="submit" className="h-11 px-5 text-base sm:justify-self-start" disabled={disabled || outdated}>
          {pending ? "Salvando…" : contract ? "Salvar alterações" : "Cadastrar contrato"}
        </Button>
      </div>
      </div>
      <Preview startsOn={startsOn} endsOn={end} limit={limit} />
    </form>
  );
}

/** O contrato como vai aparecer, para notar uma data trocada antes de salvar. */
function Preview({ startsOn, endsOn, limit }: { startsOn: string; endsOn: PlainDate | null; limit: PlainDate | null }) {
  const start = parsePlainDate(startsOn);
  const today = todayInSaoPaulo();
  return (
    <aside aria-hidden="true" className="on-pine sticky top-6 grid gap-6 rounded-xl bg-pine p-6 max-lg:hidden">
      <p className="text-lg font-semibold">Seu contrato no calendário</p>
      {limit && endsOn && start && start <= endsOn ? (
        <>
          <div key={limit} className="number-in">
            <p className="text-muted-foreground">Último dia para avisar</p>
            <p className="text-4xl font-semibold tracking-tight text-highlight tabular-nums">{formatPlainDate(limit)}</p>
          </div>
          <ContractLine startsOn={start} decideBy={limit} endsOn={endsOn} today={today} />
        </>
      ) : (
        <>
          <span className="board-hatch h-5 rounded-md opacity-35" />
          <p className="text-muted-foreground">Preencha início e fim. A faixa mostra até quando dá para decidir.</p>
        </>
      )}
    </aside>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid grid-cols-1 gap-5 rounded-xl bg-card p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
