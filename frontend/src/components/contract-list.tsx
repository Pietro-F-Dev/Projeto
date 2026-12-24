import { categoryLabels } from "@vigente/backend/domain/labels";
import type { ContractRow } from "@vigente/backend/server/contract-search";
import Link from "next/link";
import { deadlineText } from "@/lib/deadline";
import { CategoryIcon } from "./category-icon";
import { DateTile } from "./date-tile";
import { SituationBadge } from "./situation-badge";

export function ContractList({ contracts, label }: { contracts: ContractRow[]; label: string }) {
  return (
    <ul aria-label={label} className="divide-y overflow-hidden rounded-xl bg-card">
      {contracts.map((contract) => (
        <li key={contract.id}>
          <Link
            href={`/contratos/${contract.id}`}
            className="group flex gap-4 px-4 py-4 transition-colors outline-none hover:bg-mint/60 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset sm:gap-5 sm:px-5 md:items-center"
          >
            <DateTile contract={contract} />
            <span className="grid min-w-0 flex-1 gap-x-5 gap-y-2 md:grid-cols-[1fr_1.3fr_8.5rem] md:items-center">
              <span className="grid min-w-0 gap-0.5">
                <span className="font-semibold wrap-anywhere">{contract.title}</span>
                <span className="flex items-start gap-1.5 text-sm text-muted-foreground wrap-anywhere">
                  <CategoryIcon category={contract.category} className="mt-0.5 text-primary" />
                  <span className="sr-only">{categoryLabels[contract.category]},</span>
                  {contract.supplier}
                </span>
              </span>
              <span className="grid">
                <span>{deadlineText(contract)}</span>
                <span className="text-sm text-muted-foreground">
                  {contract.ownerName ? `Com ${contract.ownerName}` : "Sem responsável"}
                </span>
              </span>
              <SituationBadge situation={contract.situation} decision={contract.decision} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
