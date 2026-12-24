import { formatPlainDate } from "@vigente/backend/domain/dates";
import { billingLabels, categoryLabels } from "@vigente/backend/domain/labels";
import { getReport } from "@vigente/backend/server/reports";
import { Download } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { BarList } from "@/components/charts/bar-list";
import { ColumnChart } from "@/components/charts/column-chart";
import { Stats } from "@/components/charts/stats";
import { categoryBar, CategoryIcon } from "@/components/category-icon";
import { EmptyState } from "@/components/empty-state";
import { onPineButton, PageHeader } from "@/components/page-header";
import { Panel } from "@/components/panel";
import { PrintButton } from "@/components/print-button";
import { axisMoney, contracts, money, roundMoney, signedPercent } from "@/lib/format";
import { requireActor } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Relatórios" };

const savingsRule =
  "Na renovação, o valor pedido, ou o anterior, menos o combinado. No encerramento, até 12 meses do que renovaria sozinho.";

export default async function ReportsPage({ searchParams }: PageProps<"/relatorios">) {
  const actor = await requireActor();
  const report = await getReport(actor, Number((await searchParams).ano));
  const { year, years, contractCount, decisions, categories, months, totalCents, previousCents, suppliers, savings, adjustments } = report;
  const decided = decisions.RENOVADO + decisions.RENEGOCIACAO + decisions.ENCERRAMENTO;

  return (
    <div className="page-in grid grid-cols-1 gap-8">
      <PageHeader
        title={`Relatório de ${year}`}
        actions={<>
          <nav aria-label="Ano" className="flex gap-1 rounded-lg bg-white/10 p-1">
            {years.map((option) => (
              <Link
                key={option}
                href={`/relatorios?ano=${option}`}
                aria-current={option === year ? "page" : undefined}
                className="rounded-md px-3 py-2 outline-none hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-highlight aria-[current=page]:bg-white aria-[current=page]:font-semibold aria-[current=page]:text-pine"
              >
                {option}
              </Link>
            ))}
          </nav>
          <PrintButton />
          <a href="/relatorios/exportar" download className={onPineButton}>
            <Download aria-hidden="true" />
            Baixar planilha
          </a>
        </>}
      />

      <Stats
        items={[
          ...(totalCents !== null
            ? [
                {
                  label: "Custo no ano",
                  value: roundMoney(totalCents),
                  note: previousCents ? `${roundMoney(previousCents)} em ${year - 1}` : undefined,
                  tone: "sky" as const,
                },
                { label: "Média por mês", value: roundMoney(totalCents / 12), tone: "mint" as const },
              ]
            : []),
          { label: "Contratos no ano", value: String(contractCount), tone: "mint" },
          savings
            ? { label: "Economia no ano", value: roundMoney(savings.totalCents), tone: "lemon" as const }
            : { label: "Decisões registradas", value: String(decided), tone: "lemon" as const },
        ]}
      />

      {contractCount === 0 && decided === 0 && !savings?.totalCents ? (
        <EmptyState art="calendario" title={`Nenhum contrato em vigor em ${year}.`}>
          <p className="text-muted-foreground">Escolha outro ano no topo ou cadastre os períodos que faltam.</p>
        </EmptyState>
      ) : (
        <>
          {months && (
            <Panel><ColumnChart
              title="Custo por mês"
              description="Proporcional aos dias em vigor. Só entram períodos cadastrados: uma renovação futura não é prevista."
              data={months.map(({ month, cents }) => ({ month, value: cents }))}
              format={money}
              formatAxis={axisMoney}
              minTop={100}
            /></Panel>
          )}

          <div className={cn("grid grid-cols-1 gap-4 md:grid-cols-2", suppliers && "lg:grid-cols-3")}>
            <Panel><BarList
              title={months ? "Custo por categoria" : "Contratos por categoria"}
              rows={categories.map(({ category, count, cents }) => ({
                key: category,
                label: `${categoryLabels[category]}${cents === null ? "" : `, ${contracts(count)}`}`,
                value: cents ?? count,
                text: cents === null ? String(count) : money(cents),
                color: categoryBar(category),
                icon: <CategoryIcon category={category} />,
              }))}
            /></Panel>
            {suppliers && (
              <Panel tone="sky"><BarList
                title="Maiores fornecedores"
                rows={suppliers.map(({ name, cents }) => ({ key: name, label: name, value: cents, text: money(cents), color: "bg-chart-blue" }))}
              /></Panel>
            )}
            <Panel tone="lemon"><BarList
              title="Decisões registradas"
              rows={[
                { key: "RENOVADO", label: "Renovações", value: decisions.RENOVADO, text: String(decisions.RENOVADO) },
                { key: "RENEGOCIACAO", label: "Renegociações iniciadas", value: decisions.RENEGOCIACAO, text: String(decisions.RENEGOCIACAO), color: "bg-warning" },
                { key: "ENCERRAMENTO", label: "Encerramentos", value: decisions.ENCERRAMENTO, text: String(decisions.ENCERRAMENTO), color: "bg-input" },
              ]}
            /></Panel>
          </div>

          {savings && (
            <Panel>
              {savings.items.length > 0 ? (
                <BarList
                  title="Economia obtida"
                  description={savingsRule}
                  rows={savings.items.map(({ id, title, kind, cents }) => ({
                    key: `${id}-${kind}`,
                    label: `${title}, ${kind === "NEGOCIACAO" ? "negociação" : "encerramento"}`,
                    value: cents,
                    text: money(cents),
                    href: `/contratos/${id}`,
                  }))}
                />
              ) : (
                <section className="grid gap-1">
                  <h2 className="text-lg font-semibold">Economia obtida</h2>
                  <p>Nenhuma economia registrada em {year}. Ao renovar, informe quanto o fornecedor pediu.</p>
                </section>
              )}
            </Panel>
          )}

          {adjustments && (
            <Panel><section className="grid grid-cols-1 gap-4">
              <div>
                <h2 className="text-lg font-semibold">Reajustes nas renovações</h2>
                <p className="text-sm text-muted-foreground">Valor antes e depois de cada período que começou em {year}.</p>
              </div>
              {adjustments.length === 0 ? (
                <p className="border-t pt-4">Nenhuma renovação com valor para comparar.</p>
              ) : (
                <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Reajustes nas renovações">
                  <table className="w-full text-left max-sm:text-sm">
                    <thead className="text-sm text-muted-foreground">
                      <tr>
                        <th scope="col" className="py-2 pr-4 font-normal">Contrato</th>
                        <th scope="col" className="py-2 pr-4 font-normal max-sm:hidden">Desde</th>
                        <th scope="col" className="py-2 pr-4 text-right font-normal">Antes</th>
                        <th scope="col" className="py-2 pr-4 text-right font-normal">Depois</th>
                        <th scope="col" className="py-2 text-right font-normal">Reajuste</th>
                      </tr>
                    </thead>
                    <tbody>
                      {adjustments.map((row) => (
                        <tr key={`${row.id}-${row.startsOn}`} className="border-t">
                          <th scope="row" className="py-3 pr-4 font-medium">
                            <Link href={`/contratos/${row.id}`} className="underline-offset-4 hover:underline">{row.title}</Link>
                          </th>
                          <td className="py-3 pr-4 tabular-nums max-sm:hidden">{formatPlainDate(row.startsOn)}</td>
                          <td className="py-3 pr-4 text-right whitespace-nowrap tabular-nums">{money(row.previousCents)}</td>
                          <td className="py-3 pr-4 text-right whitespace-nowrap tabular-nums">
                            {money(row.currentCents)}
                            <span className="max-sm:hidden"> {billingLabels[row.billing]}</span>
                          </td>
                          <td className="py-3 text-right font-medium tabular-nums">{signedPercent(row.percent)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section></Panel>
          )}
        </>
      )}
    </div>
  );
}
