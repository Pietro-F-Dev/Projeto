export type BoardRow = {
  name: string;
  start: number;
  /** Data limite e fim, como dia do ano (0 é 1º de janeiro). */
  limit: number;
  end: number;
  decided?: { day: number; label: string; renews?: boolean };
};

/** Ano fictício. O aluguel fica sem decisão de propósito: é o que falta resolver. */
export const boardRows: BoardRow[] = [
  { name: "Internet", start: 0, limit: 89, end: 119, decided: { day: 72, label: "Encerrado" } },
  { name: "Seguro", start: 0, limit: 150, end: 180, decided: { day: 132, label: "Renovado", renews: true } },
  { name: "Aluguel", start: 0, limit: 229, end: 319 },
  { name: "Sistema de caixa", start: 31, limit: 273, end: 303, decided: { day: 262, label: "Renegociado", renews: true } },
  { name: "Contabilidade", start: 59, limit: 312, end: 342, decided: { day: 301, label: "Renovado", renews: true } },
];

export type BoardStatus = { kind: "ok" | "soon" | "late" | "done"; label: string };

export function boardStatus(row: BoardRow, day: number): BoardStatus {
  if (row.decided && day >= row.decided.day) return { kind: "done", label: row.decided.label };
  if (day > row.limit) return { kind: "late", label: day > row.end ? "Vencido" : "Prazo perdido" };
  if (row.limit - day <= 30) return { kind: "soon", label: day === row.limit ? "Decidir hoje" : `Decidir em ${row.limit - day} d` };
  return { kind: "ok", label: "Em dia" };
}
