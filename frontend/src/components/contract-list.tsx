import type { ContractRow } from "@vigente/backend/server/contract-search";
import Link from "next/link";
import { deadlineText } from "@/lib/deadline";
import { SituationBadge } from "./situation-badge";

export function ContractList({ contracts, label }: { contracts: ContractRow[]; label: string }) {
  return (
    <ul aria-label={label} className="divide-y border-y">
      {contracts.map((contract) => (
        <li key={contract.id}>
          <Link
            href={`/contratos/${contract.id}`}
            className="grid gap-x-6 gap-y-2 py-4 outline-none hover:bg-muted/60 focus-visible:ring-3 focus-visible:ring-ring md:grid-cols-[1fr_1.2fr_10rem]  md:items-center"
          >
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
          </Link>
        </li>
      ))}
    </ul>
  );
}
