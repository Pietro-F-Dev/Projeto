import { categoryLabels } from "@vigente/backend/domain/labels";
import type { ContractRow } from "@vigente/backend/server/contract-search";
import Link from "next/link";
import { deadlineText } from "@/lib/deadline";
import { cn } from "@/lib/utils";
import { CategoryIcon } from "./category-icon";
import { Morph } from "./morph";
import { DateTile } from "./date-tile";
import { SituationBadge } from "./situation-badge";

type Props = {
  contracts: ContractRow[];
  label: string;
  /** Só o nome e o prazo, que já diz a situação. O resto está a um toque. */
  brief?: boolean;
};

export function ContractList({ contracts, label, brief = false }: Props) {
  return (
    <ul aria-label={label} className={"divide-y overflow-hidden rounded-xl bg-card"}>
      {contracts.map((contract) => (
        <li key={contract.id}>
          <Link
            href={`/contratos/${contract.id}`}
            className={cn(
              "group flex gap-4 px-4 py-4 transition-colors outline-none hover:bg-mint/60 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset sm:gap-5 sm:px-5 md:items-center",
              brief && "items-center py-3",
            )}
          >
            <Morph name={`data-${contract.id}`}><DateTile contract={contract} /></Morph>
            <span className={cn("grid min-w-0 flex-1 gap-x-5 md:items-center", brief ? "gap-y-0.5 md:grid-cols-2" : "gap-y-2 md:grid-cols-[1fr_1.3fr_8.5rem]")}>
              <span className="grid min-w-0 gap-0.5">
                <Morph name={`nome-${contract.id}`}><span className="w-fit font-semibold wrap-anywhere">{contract.title}</span></Morph>
                {!brief && (
                  <span className="flex items-center gap-2 text-sm text-muted-foreground wrap-anywhere">
                    <CategoryIcon category={contract.category} />
                    <span className="sr-only">{categoryLabels[contract.category]},</span>
                    {contract.supplier}
                  </span>
                )}
              </span>
              <span className={cn(brief && "max-md:text-sm max-md:text-muted-foreground")}>{deadlineText(contract)}</span>
              <span className={brief ? "sr-only" : "max-md:sr-only"}>
                <SituationBadge situation={contract.situation} decision={contract.decision} />
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
