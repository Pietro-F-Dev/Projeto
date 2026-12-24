import { categoryLabels } from "@vigente/backend/domain/labels";
import type { ContractRow } from "@vigente/backend/server/contract-search";
import Link from "next/link";
import { deadlineText } from "@/lib/deadline";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "./category-icon";
import { DateTile } from "./date-tile";
import { SituationBadge } from "./situation-badge";

type Props = {
  contracts: ContractRow[];
  label: string;
  /** No celular, só o nome e o prazo. O resto está a um toque. */
  brief?: boolean;
  /** No computador, as linhas dividem a altura que sobrar. */
  stretch?: boolean;
};

export function ContractList({ contracts, label, brief = false, stretch = false }: Props) {
  const extra = brief && "max-md:hidden";
  return (
    <ul aria-label={label} className={cn("divide-y overflow-hidden rounded-xl bg-card", stretch && "lg:flex lg:flex-col")}>
      {contracts.map((contract) => (
        <li key={contract.id} className={cn(stretch && "lg:grid lg:flex-1")}>
          <Link
            href={`/contratos/${contract.id}`}
            className={cn(
              "group flex gap-4 px-4 py-4 transition-colors outline-none hover:bg-mint/60 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset sm:gap-5 sm:px-5 md:items-center",
              brief && "max-md:items-center max-md:py-3",
            )}
          >
            <DateTile contract={contract} />
            <span className={cn("grid min-w-0 flex-1 gap-x-5 gap-y-2 md:grid-cols-[1fr_1.3fr_8.5rem] md:items-center", brief && "max-md:gap-y-0.5")}>
              <span className="grid min-w-0 gap-0.5">
                <span className="font-semibold wrap-anywhere">{contract.title}</span>
                <span className={cn("flex items-start gap-1.5 text-sm text-muted-foreground wrap-anywhere", extra)}>
                  <CategoryIcon category={contract.category} className="mt-0.5 text-primary" />
                  <span className="sr-only">{categoryLabels[contract.category]},</span>
                  {contract.supplier}
                </span>
              </span>
              <span className="grid">
                <span className={cn(brief && "max-md:text-sm max-md:text-muted-foreground")}>{deadlineText(contract)}</span>
                <span className={cn("text-sm text-muted-foreground", extra)}>
                  {contract.ownerName ? `Com ${contract.ownerName}` : "Sem responsável"}
                </span>
              </span>
              <span className={cn(brief && "max-md:sr-only")}>
                <SituationBadge situation={contract.situation} decision={contract.decision} />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
