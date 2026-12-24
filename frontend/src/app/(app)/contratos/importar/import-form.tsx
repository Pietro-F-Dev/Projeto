"use client";

import { decodeCsv } from "@vigente/backend/domain/csv";
import { formatPlainDate } from "@vigente/backend/domain/dates";
import { billingLabels } from "@vigente/backend/domain/labels";
import type { ImportPreview } from "@vigente/backend/server/import";
import { unstable_rethrow } from "next/navigation";
import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { FormError } from "@/components/field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { contracts, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { importContractsAction, previewImportAction } from "./actions";

const MAX_BYTES = 500_000;
const link = "font-medium text-primary underline underline-offset-4";
const statusLabels = { PRONTO: "Pronto", REPETIDO: "Já cadastrado", ERRO: "Corrigir" } as const;
const statusColors = { PRONTO: "bg-primary", REPETIDO: "bg-input", ERRO: "bg-destructive" } as const;

export function ImportForm() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  const [checked, setChecked] = useState<{ text: string; preview: ImportPreview } | null>(null);
  const [created, setCreated] = useState<number>();
  // Escolher outro arquivo enquanto o primeiro é conferido: só vale o último.
  const latest = useRef(0);

  function run(work: () => Promise<void>) {
    startTransition(async () => {
      try {
        await work();
      } catch (failure) {
        unstable_rethrow(failure);
        setError("Não foi possível concluir. Verifique sua internet e tente de novo.");
      }
    });
  }

  function choose(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    // Permite escolher de novo o mesmo arquivo, depois de corrigi-lo.
    const reset = () => (input.value = "");
    if (!file) return;
    const turn = ++latest.current;
    setChecked(null);
    setCreated(undefined);
    setError(undefined);
    if (/\.(xlsx?|ods|numbers)$/i.test(file.name)) {
      reset();
      return setError("Este arquivo não é CSV. No Excel, abra Arquivo, Salvar como, e escolha CSV UTF-8.");
    }
    if (file.size > MAX_BYTES) {
      reset();
      return setError("A planilha é grande demais. Divida em arquivos de até 500 contratos.");
    }
    run(async () => {
      const text = decodeCsv(new Uint8Array(await file.arrayBuffer()));
      reset();
      const result = await previewImportAction(text);
      if (turn !== latest.current) return;
      setError(result.error);
      if (result.preview) setChecked({ text, preview: result.preview });
    });
  }

  function confirm(text: string) {
    setError(undefined);
    run(async () => {
      const result = await importContractsAction(text);
      setError(result.error);
      if (result.created === undefined) return;
      setChecked(null);
      setCreated(result.created);
    });
  }

  const preview = checked?.preview;
  const wrong = preview?.rows.filter((row) => row.status === "ERRO") ?? [];

  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="grid grid-cols-1 gap-6 rounded-xl bg-card p-5 sm:p-6 lg:grid-cols-2 lg:gap-12">
        <div className="grid content-start gap-3">
          <Label htmlFor="planilha" className="text-base">Planilha em CSV</Label>
          <input
            id="planilha"
            type="file"
            accept=".csv,.txt,.xlsx,.xls,text/csv"
            disabled={pending}
            onChange={choose}
            className="w-full min-w-0 rounded-lg border border-dashed border-input p-3 outline-none file:mr-3 file:h-11 file:rounded-md file:border-0 file:bg-primary file:px-4 file:font-medium file:text-primary-foreground focus-visible:ring-3 focus-visible:ring-ring"
          />
          <p role="status" className="empty:hidden">{pending ? "Trabalhando…" : ""}</p>
          <FormError message={error} />
        </div>
        <div className="grid content-start gap-2">
          <h2 className="font-semibold">Como preparar</h2>
          <p>
            <a href="/contratos/importar/modelo" download className={link}>Baixe o modelo</a> e troque os exemplos, ou use
            uma planilha sua com as colunas Nome, Fornecedor, Início, Fim e Dias de aviso.
          </p>
          <p className="text-muted-foreground">
            Categoria, Renova sozinho, Responsável, Valor e Cobrança são opcionais. A planilha baixada em Relatórios também serve.
          </p>
        </div>
      </div>

      {created !== undefined && (
        <div role="status" className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-xl bg-mint p-5 sm:p-6">
          <p className="text-lg font-semibold">
            {created === 0 ? "Todos já estavam cadastrados." : `${contracts(created)} ${created === 1 ? "importado" : "importados"}.`}
          </p>
          <Link href="/contratos" className={link}>Ver contratos</Link>
        </div>
      )}

      {checked && preview && (
        <section className="grid grid-cols-1 gap-5 rounded-xl bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Confira antes de gravar</h2>
              <p className="text-muted-foreground">
                {[
                  `${preview.ready} para importar`,
                  preview.repeated > 0 && (preview.repeated === 1
                      ? "1 já cadastrado, que será ignorado"
                      : `${preview.repeated} já cadastrados, que serão ignorados`),
                  preview.invalid > 0 && `${preview.invalid} para corrigir`,
                ].filter(Boolean).join(", ")}
                .
              </p>
            </div>
            <Button
              type="button"
              className="h-11 px-5 text-base"
              disabled={pending || preview.invalid > 0 || preview.ready === 0}
              onClick={() => confirm(checked.text)}
            >
              Importar {contracts(preview.ready)}
            </Button>
          </div>

          {wrong.length > 0 && (
            <div className="grid gap-2 rounded-md bg-blush p-4">
              <p className="font-medium">Corrija no arquivo e escolha-o de novo. Nada foi gravado.</p>
              <ul className="grid gap-1">
                {wrong.slice(0, 10).map((row) => (
                  <li key={row.line} className="wrap-anywhere">Linha {row.line}: {row.message}</li>
                ))}
              </ul>
              {wrong.length > 10 && <p>E mais {wrong.length - 10}, marcados na tabela.</p>}
            </div>
          )}

          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Linhas da planilha">
            <table className="w-full text-left max-sm:text-sm" aria-label="Conferência da planilha">
              <thead className="text-sm text-muted-foreground">
                <tr className="[&_th]:py-2 [&_th]:pr-4 [&_th]:font-normal">
                  <th scope="col">Contrato</th>
                  <th scope="col">Fim</th>
                  <th scope="col">Decidir até</th>
                  <th scope="col">Renova sozinho</th>
                  <th scope="col" className="text-right">Valor</th>
                  <th scope="col">Situação</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((row) => (
                  <tr key={row.line} className="border-t [&>*]:py-3 [&>*]:pr-4">
                    <th scope="row" className="min-w-40 font-medium wrap-anywhere">
                      {row.title || `Linha ${row.line}`}
                      <span className="block text-sm font-normal text-muted-foreground">{row.supplier}</span>
                    </th>
                    <td className="tabular-nums">{row.endsOn ? formatPlainDate(row.endsOn) : ""}</td>
                    <td className="font-medium tabular-nums">{row.decideBy ? formatPlainDate(row.decideBy) : ""}</td>
                    <td>{row.autoRenews === null ? "" : row.autoRenews ? "Sim" : "Não"}</td>
                    <td className="text-right whitespace-nowrap tabular-nums">
                      {row.amountCents !== null && row.billing ? `${money(row.amountCents)} ${billingLabels[row.billing]}` : ""}
                    </td>
                    <td className="whitespace-nowrap">
                      <span className="flex items-center gap-2 text-sm font-medium">
                        <span aria-hidden="true" className={cn("size-2.5 rounded-full", statusColors[row.status])} />
                        {statusLabels[row.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
