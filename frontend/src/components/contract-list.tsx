import type { ContractRow } from "@vigente/backend/server/contract-search";
import Link from "next/link";
import { deadlineText } from "@/lib/deadline";
import { DateTile } from "./date-tile";
import { SituationBadge } from "./situation-badge";

export function ContractList({ contracts, label }: { contracts: ContractRow[]; label: string }) {
  return (
    <ul aria-label={label} className="divide-y overflow-hidden rounded-xl bg-card">
      {contracts.map((contract) => (
        <li key={contract.id}>
          <Link
            href={`/contratos/${contract.id}`}
            className="flex gap-4 px-4 py-4 outline-none hover:bg-mint/50 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset sm:gap-5 sm:px-5 md:items-center"
          >
            <DateTile contract={contract} />
            <span className="grid min-w-0 flex-1 gap-x-5 gap-y-2 md:grid-cols-[1fr_1.3fr_8.5rem] md:items-center">
            <span className="grid min-w-0">
              <span className="font-semibold wrap-anywhere">{contract.title}</span>
              <span className="text-sm text-muted-foreground wrap-anywhere">{contract.supplier}</span>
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
