import { adjustLabels, formatPercent } from "@vigente/backend/domain/adjustment";
import { todayInSaoPaulo } from "@vigente/backend/domain/dates";
import { letterKinds, noticeLetter, type LetterKind } from "@vigente/backend/domain/letter";
import { can } from "@vigente/backend/domain/permissions";
import { getExpectedRenewal } from "@vigente/backend/server/adjustment";
import { getCompany } from "@vigente/backend/server/companies";
import type { Metadata } from "next";
import Link from "next/link";
import { NoAccess } from "@/components/no-access";
import { onPineButton, PageHeader } from "@/components/page-header";
import { formatMonth } from "@/lib/dates";
import { requireActor } from "@/lib/session";
import { cn } from "@/lib/utils";
import { loadContract } from "../../load";
import { LetterEditor } from "./letter";

export const metadata: Metadata = { title: "Carta de aviso" };

const kindLabels: Record<LetterKind, string> = { ENCERRAR: "Não renovar", RENEGOCIAR: "Renegociar" };

export default async function LetterPage({ params, searchParams }: PageProps<"/contratos/[id]/carta">) {
  const actor = await requireActor();
  if (!can(actor.role, "contract.manage")) return <NoAccess />;
  const [contract, company, { tipo }] = await Promise.all([loadContract(actor, (await params).id), getCompany(actor), searchParams]);
  if (contract.situation === "ENCERRADO") return <p>Este contrato já foi encerrado.</p>;

  const kind = letterKinds.find((option) => option === tipo) ?? (contract.decision === "RENEGOCIAR" ? "RENEGOCIAR" : "ENCERRAR");
  const expected = kind === "RENEGOCIAR" ? await getExpectedRenewal(actor, contract) : null;
  const percent = expected && formatPercent(expected.percent);
  const rule = expected?.month
    ? `${adjustLabels[contract.adjustBy!]}, com variação de ${percent} nos 12 meses até ${formatMonth(expected.month)}`
    : expected
      ? `${percent} ao renovar`
      : undefined;

  return (
    <div className="page-in grid grid-cols-1 gap-8 print:block">
      <div className="grid grid-cols-1 gap-8 print:hidden">
        <PageHeader
          title="Carta de aviso"
          intro={`${contract.title}, ${contract.supplier}`}
          actions={<Link href={`/contratos/${contract.id}`} className={onPineButton}>Voltar ao contrato</Link>}
        />
        <nav aria-label="Tipo de carta" className="flex flex-wrap gap-2">
          {letterKinds.map((option) => (
            <Link
              key={option}
              href={`?tipo=${option}`}
              replace
              aria-current={option === kind ? "page" : undefined}
              className={cn(
                "inline-flex h-11 items-center rounded-lg px-5 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring",
                option === kind ? "bg-primary text-primary-foreground" : "bg-card hover:bg-secondary",
              )}
            >
              {kindLabels[option]}
            </Link>
          ))}
        </nav>
      </div>
      <LetterEditor
        key={kind}
        initial={noticeLetter({ ...contract, kind, company: company.name, today: todayInSaoPaulo(), rule })}
      />
    </div>
  );
}
