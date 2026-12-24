import { categories, situations } from "@vigente/backend/domain/contract";
import { categoryLabels, situationLabels } from "@vigente/backend/domain/labels";
import { can } from "@vigente/backend/domain/permissions";
import { listContracts } from "@vigente/backend/server/contract-search";
import { FileUp, Plus } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ContractList } from "@/components/contract-list";
import { EmptyState } from "@/components/empty-state";
import { Field } from "@/components/field";
import { highlightButton, onPineButton, PageHeader } from "@/components/page-header";
import { SelectField } from "@/components/select-field";
import { Button, buttonVariants } from "@/components/ui/button";
import { requireActor } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Contratos" };

export default async function ContractsPage({ searchParams }: PageProps<"/contratos">) {
  const actor = await requireActor();
  const params = await searchParams;
  const query = typeof params.busca === "string" ? params.busca.trim() : "";
  const situation = situations.find((option) => option === params.situacao);
  const category = categories.find((option) => option === params.categoria);
  const mine = params.meus === "1";
  const { contracts, total, page, pages } = await listContracts(actor, {
    query,
    situation,
    category,
    mine,
    page: params.pagina ? Number(params.pagina) : 1,
  });
  const filtered = Boolean(query || situation || category || mine);
  const pageLink = (target: number) =>
    `/contratos?${new URLSearchParams({
      ...(query && { busca: query }),
      ...(situation && { situacao: situation }),
      ...(category && { categoria: category }),
      ...(mine && { meus: "1" }),
      pagina: String(target),
    })}`;
  const canManage = can(actor.role, "contract.manage");
  const outline = cn(buttonVariants({ variant: "outline" }), "h-11 px-4 text-base");

  return (
    <div className="page-in grid grid-cols-1 gap-6">
      <PageHeader
        title="Contratos"
        intro="Em ordem de data limite: o que pede decisão vem primeiro."
        actions={
          <>
            {canManage && <Link href="/contratos/importar" className={onPineButton}><FileUp aria-hidden="true" />Importar planilha</Link>}
            {canManage && <Link href="/contratos/novo" className={highlightButton}><Plus aria-hidden="true" />Novo contrato</Link>}
          </>
        }
      />

      {/* A chave refaz os campos quando os filtros mudam pelo endereço. */}
      <Form
        key={JSON.stringify([query, situation, category, mine])}
        action="/contratos"
        role="search"
        className="grid items-end gap-3 rounded-xl bg-mint p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-[1.6fr_1fr_1fr_auto_auto]"
      >
        <Field name="busca" label="Buscar" type="search" placeholder="Nome ou fornecedor" defaultValue={query} maxLength={100} />
        <SelectField name="situacao" label="Situação" defaultValue={situation ?? ""}>
          {[["", "Todas"], ...situations.map((option) => [option, situationLabels[option]])]}
        </SelectField>
        <SelectField name="categoria" label="Categoria" defaultValue={category ?? ""}>
          {[["", "Todas"], ...categories.map((option) => [option, categoryLabels[option]])]}
        </SelectField>
        <label className="flex h-11 items-center gap-2 whitespace-nowrap">
          <input type="checkbox" name="meus" value="1" defaultChecked={mine} className="size-5 accent-primary" />
          Só os meus
        </label>
        <Button type="submit" className="h-11 px-5 text-base">
          Filtrar
        </Button>
      </Form>

      {filtered && (
        <p role="status" className="flex flex-wrap items-center gap-x-4">
          {total === 1 ? "1 contrato encontrado" : `${total} contratos encontrados`}
          <Link href="/contratos" className="py-2 font-medium text-primary underline">
            Limpar filtros
          </Link>
        </p>
      )}
      {contracts.length > 0 ? (
        <ContractList contracts={contracts} label="Contratos" />
      ) : filtered ? (
        <EmptyState art="busca" title="Nada com esses filtros.">
          <p className="text-muted-foreground">Tente só uma parte do nome, ou limpe os filtros para ver tudo.</p>
        </EmptyState>
      ) : (
        <EmptyState art="contrato" title="Nenhum contrato em andamento.">
          {canManage && <Link href="/contratos/novo" className={cn(buttonVariants(), "h-11 px-5 text-base")}>Cadastrar contrato</Link>}
        </EmptyState>
      )}
      {!filtered && (
        <p>
          Contratos já encerrados ficam em{" "}
          <Link href="/contratos?situacao=ENCERRADO" className="font-medium text-primary underline">
            Encerrados
          </Link>
          .
        </p>
      )}
      {pages > 1 && (
        <nav aria-label="Páginas" className="flex flex-wrap items-center gap-3">
          {page > 1 && <Link href={pageLink(page - 1)} className={outline}>Anterior</Link>}
          <span>Página {page} de {pages}</span>
          {page < pages && <Link href={pageLink(page + 1)} className={outline}>Próxima</Link>}
        </nav>
      )}
    </div>
  );
}
