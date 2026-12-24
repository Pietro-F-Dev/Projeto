import "server-only";
import type { AdjustRule } from "../domain/adjustment";
import type { Billing, Category } from "../domain/contract";
import type { Role } from "../domain/permissions";

type Row = {
  title: string;
  supplier: string;
  category: Category;
  /** Em reais. */
  amount: number;
  billing: Billing;
  /** Dias até o fim do período. Negativo: já terminou. */
  endsIn: number;
  noticeDays: number;
  autoRenews: boolean;
  owner: "ADMIN" | "GESTOR" | null;
  /** Reajuste do período anterior para o atual. Com ele, o contrato já foi renovado uma vez. */
  previousAmount?: number;
  /** Quanto o fornecedor tinha pedido na renovação. */
  proposedAmount?: number;
  renegotiating?: string;
  ending?: string;
  note?: string;
  adjustBy?: AdjustRule;
  /** Só no FIXO, em centésimos. */
  adjustPercent?: number;
  quotes?: { supplier: string; amount: number; billing?: Billing; notes?: string }[];
  /** Dias a partir da visita. Negativo: já passou. */
  reminder?: { text: string; inDays: number; for: Role | null };
};

const row = (
  title: string, supplier: string, category: Category, amount: number, billing: Billing,
  endsIn: number, noticeDays: number, autoRenews: boolean, owner: Row["owner"], extra: Partial<Row> = {},
): Row => ({ title, supplier, category, amount, billing, endsIn, noticeDays, autoRenews, owner, ...extra });

/** Uma pequena rede de cafés, com duas lojas e uma cozinha. Datas relativas ao dia da visita. */
export const demoContracts: Row[] = [
  row("Manutenção do ar-condicionado", "Clima Bom", "SERVICOS", 380, "MENSAL", -6, 30, false, "GESTOR", { note: "Técnico confirmou que atende até resolvermos.", reminder: { text: "Cobrar o contrato novo da Clima Bom", inDays: 0, for: "ADMIN" } }),
  row("Internet da loja Centro", "Rede Veloz", "INTERNET_TELEFONE", 249.9, "MENSAL", 21, 30, true, "GESTOR", { previousAmount: 229.9, adjustBy: "IPCA", quotes: [{ supplier: "FibraMais", amount: 199.9, notes: "Mesma velocidade, instalação grátis." }, { supplier: "Conecta Sul", amount: 3240, billing: "ANUAL", notes: "Dobro da velocidade, pago de uma vez." }], reminder: { text: "Ligar para a Rede Veloz e pedir desconto", inDays: -1, for: "GESTOR" } }),
  row("Aluguel da loja Centro", "Imobiliária São Bento", "IMOVEL", 6800, "MENSAL", 93, 90, true, "ADMIN", { previousAmount: 6350, adjustBy: "IGPM", quotes: [{ supplier: "Imóveis Ipê", amount: 6400, notes: "Ponto na rua de trás, um pouco menor." }], renegotiating: "Pedir reajuste menor: o ponto ao lado está vazio.", note: "Reunião marcada com a imobiliária.", reminder: { text: "Levar a proposta de reajuste à imobiliária", inDays: 1, for: "ADMIN" } }),
  row("Seguro das lojas", "Porto Firme", "SEGUROS", 5400, "ANUAL", 38, 30, false, "ADMIN", { previousAmount: 4980, adjustBy: "FIXO", adjustPercent: 600, quotes: [{ supplier: "Seguradora Aurora", amount: 5150, notes: "Cobre as duas lojas e a cozinha." }, { supplier: "Abrigo Seguros", amount: 495, billing: "MENSAL" }], proposedAmount: 5900, reminder: { text: "Pedir cotação a outra seguradora", inDays: 3, for: "GESTOR" } }),
  row("Locação da máquina de espresso", "Café & Vapor", "EQUIPAMENTOS", 890, "MENSAL", 74, 60, true, "GESTOR", { previousAmount: 820, adjustBy: "IPCA" }),
  row("Sistema de caixa", "PontoVenda", "SISTEMAS", 319, "MENSAL", 48, 30, true, "GESTOR", { reminder: { text: "Comparar preços com outro sistema", inDays: 6, for: null } }),
  row("Contabilidade", "Prisma Contábil", "SERVICOS", 1250, "MENSAL", 85, 60, true, "ADMIN", { previousAmount: 1150, adjustBy: "INPC", proposedAmount: 1380 }),
  row("Coleta de óleo usado", "Recicla Óleo", "SERVICOS", 90, "MENSAL", 28, 0, true, null),
  row("Música ambiente", "Som de Loja", "SISTEMAS", 69.9, "MENSAL", 55, 15, true, null),
  row("Dedetização", "Fim da Linha", "SERVICOS", 1440, "ANUAL", 96, 30, false, "GESTOR"),
  row("Telefone fixo", "Rede Veloz", "INTERNET_TELEFONE", 79.9, "MENSAL", 40, 30, true, "GESTOR", { ending: "Ninguém mais usa: os pedidos chegam pelo celular." }),
  row("Aluguel da cozinha", "Galpões do Vale", "IMOVEL", 4200, "MENSAL", 188, 90, true, "ADMIN", { previousAmount: 3950, adjustBy: "IPCA" }),
  row("Fornecimento de café", "Fazenda Alto Claro", "OUTROS", 7600, "MENSAL", 150, 45, false, "ADMIN"),
  row("Internet da loja Jardim", "FibraMais", "INTERNET_TELEFONE", 199.9, "MENSAL", 164, 30, true, "GESTOR"),
  row("Entrega por aplicativo", "Leva Já", "SERVICOS", 450, "MENSAL", 132, 30, true, "GESTOR"),
  row("Extintores", "Alerta Fogo", "SEGUROS", 960, "ANUAL", 205, 30, false, "GESTOR", { reminder: { text: "Conferir a data da recarga nas duas lojas", inDays: 5, for: "LEITOR" } }),
  row("Lavanderia dos uniformes", "Branco Total", "SERVICOS", 520, "MENSAL", 176, 30, true, null),
  row("Folha de pagamento", "Folha Certa", "SISTEMAS", 189, "MENSAL", 222, 30, true, "ADMIN"),
  row("Aluguel da loja Jardim", "Nunes Imóveis", "IMOVEL", 5900, "MENSAL", 310, 90, true, "ADMIN", { previousAmount: 5600, adjustBy: "IGPM", proposedAmount: 6200 }),
  row("Freezers", "Gelo Sul", "EQUIPAMENTOS", 640, "MENSAL", 268, 60, true, "GESTOR"),
  row("Site e cardápio digital", "Estúdio Traço", "SISTEMAS", 1080, "ANUAL", 290, 30, true, null),
  row("Plano de saúde da equipe", "Vida Plena", "SEGUROS", 3850, "MENSAL", 335, 60, true, "ADMIN", { previousAmount: 3490, proposedAmount: 4180, reminder: { text: "Atualizar a lista de pessoas no plano", inDays: 20, for: "ADMIN" } }),
  row("Monitoramento das câmeras", "Olho Vivo", "SERVICOS", 280, "MENSAL", 247, 30, true, "GESTOR"),
  row("Filtro de água", "Fonte Pura", "EQUIPAMENTOS", 110, "MENSAL", -45, 30, true, "GESTOR", { ending: "Compramos um filtro próprio." }),
  row("Panfletagem", "Rua Afora", "OUTROS", 700, "MENSAL", -80, 0, false, null, { ending: "Trouxe pouco movimento." }),
];
