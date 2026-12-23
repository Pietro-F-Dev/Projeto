import { formatPlainDate } from "@vigente/backend/domain/dates";
import type { ContractRow } from "@vigente/backend/server/contract-search";

export const days = (count: number) => (count === 1 ? "1 dia" : `${count} dias`);

type Timing = Pick<
  ContractRow,
  "situation" | "decideBy" | "endsOn" | "daysToDecide" | "daysToEnd" | "autoRenews"
>;

/** Uma frase que diz o que fazer e até quando. */
export function deadlineText(contract: Timing): string {
  const { situation, daysToDecide, daysToEnd, autoRenews } = contract;
  const limit = formatPlainDate(contract.decideBy);
  const end = formatPlainDate(contract.endsOn);
  switch (situation) {
    case "VENCIDO":
      return `Terminou há ${days(-daysToEnd)}${autoRenews ? " e pode ter renovado sozinho" : ""}`;
    case "PRAZO_PERDIDO":
      return `O prazo para avisar passou há ${days(-daysToDecide)}. ${autoRenews ? "Renova sozinho" : "Termina"} em ${end}`;
    case "DECIDIR":
      return daysToDecide === 0 ? "Decida hoje" : `Decida até ${limit}, em ${days(daysToDecide)}`;
    case "EM_DIA":
      return `Decida até ${limit}`;
    case "ENCERRANDO":
      return `Termina em ${end}`;
    case "ENCERRADO":
      return `Terminou em ${end}`;
  }
}
