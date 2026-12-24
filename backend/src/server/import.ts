import "server-only";
import { randomUUID } from "node:crypto";
import { categories, type Billing, type Category } from "../domain/contract";
import { parseCsv, toCsv } from "../domain/csv";
import { formatPlainDate, todayInSaoPaulo } from "../domain/dates";
import { AppError } from "../domain/errors";
import { categoryLabels } from "../domain/labels";
import type { Actor } from "../domain/permissions";
import { searchable } from "../domain/text";
import type { Prisma } from "../generated/prisma/client";
import { assertCan, assertNotDemo } from "./actor";
import { assertRoom } from "./plans";
import { assertMember, parseContract, toPlain, type ContractInput } from "./contracts";
import { prisma } from "./db";

const MAX_ROWS = 500;
const MAX_LENGTH = 1_000_000;

type Db = Prisma.TransactionClient;

const columns = {
  title: "Nome",
  supplier: "Fornecedor",
  category: "Categoria",
  startsOn: "Início",
  endsOn: "Fim",
  noticeDays: "Dias de aviso",
  autoRenews: "Renova sozinho",
  owner: "Responsável",
  amount: "Valor",
  billing: "Cobrança",
} as const;
type Column = keyof typeof columns;
const required: Column[] = ["title", "supplier", "startsOn", "endsOn", "noticeDays"];

const invalid = (message: string) => new AppError("INVALID", message);

function readRows(text: string) {
  if (text.length > MAX_LENGTH) throw invalid("A planilha é grande demais. Divida em arquivos menores.");
  const [header, ...rows] = parseCsv(text);
  if (!header) throw invalid("O arquivo está vazio.");
  const names = header.cells.map(searchable);
  const position = Object.fromEntries(
    Object.entries(columns).map(([column, name]) => [column, names.indexOf(searchable(name))]),
  ) as Record<Column, number>;
  const missing = required.filter((column) => position[column] < 0).map((column) => columns[column]);
  if (missing.length > 0)
    throw invalid(`Não encontrei na primeira linha: ${missing.join(", ")}. Use o modelo como base.`);
  if (rows.length === 0) throw invalid("A planilha só tem os títulos das colunas.");
  if (rows.length > MAX_ROWS) throw invalid(`Cada planilha pode ter até ${MAX_ROWS} contratos. Esta tem ${rows.length}.`);
  return rows.map(({ line, cells }) => ({
    line,
    cell: (column: Column) => (cells[position[column]] ?? "").trim(),
  }));
}

function readDate(text: string, name: string): string {
  const match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(text);
  const iso = match ? `${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}` : text;
  // Um dia que não existe, como 31/02, também cai aqui.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || Number.isNaN(Date.parse(iso)) || new Date(iso).toISOString().slice(0, 10) !== iso)
    throw invalid(`${name} "${text}" não é uma data válida. Escreva como 31/12/2027.`);
  return iso;
}

function readOption<T>(text: string, name: string, options: Record<string, T>, whenEmpty: T): T {
  const key = searchable(text);
  if (!key) return whenEmpty;
  if (!Object.hasOwn(options, key)) throw invalid(`${name} "${text}" não é uma opção conhecida.`);
  return options[key];
}

const yesNo = { sim: true, s: true, nao: false, n: false };
const billingNames: Record<string, Billing> = {
  "por mes": "MENSAL", mensal: "MENSAL", mes: "MENSAL", "por ano": "ANUAL", anual: "ANUAL", ano: "ANUAL",
};
const categoryNames: Record<string, Category> = Object.fromEntries(
  categories.map((category) => [searchable(categoryLabels[category]), category]),
);

type Member = { id: string; name: string; email: string };

function readOwner(text: string, members: Member[]): string | null {
  const key = searchable(text);
  if (!key) return null;
  const found = members.filter((member) => searchable(member.name) === key || member.email.toLowerCase() === key);
  if (found.length === 0) throw invalid(`Responsável "${text}" não está na equipe.`);
  if (found.length > 1) throw invalid(`Há mais de uma pessoa chamada "${text}". Use o e-mail dela.`);
  return found[0].id;
}

/** O mesmo contrato: igual nome, fornecedor e fim. */
const keyOf = (search: string, endsOn: Date) => `${search}|${toPlain(endsOn)}`;

/** Lê e confere cada linha. Usada na prévia e de novo na gravação: a prévia do navegador não é prova. */
async function checkRows(db: Db, actor: Actor, text: string) {
  const rows = readRows(text);
  const [members, saved] = await Promise.all([
    db.membership.findMany({
      where: { companyId: actor.companyId },
      select: { user: { select: { id: true, name: true, email: true } } },
    }),
    db.contract.findMany({
      where: { companyId: actor.companyId },
      select: { search: true, endsOn: true, periods: { select: { endsOn: true } } },
    }),
  ]);
  const team = members.map((member) => member.user);
  const seen = new Set(
    saved.flatMap(({ search, endsOn, periods }) => [endsOn, ...periods.map((period) => period.endsOn)].map((end) => keyOf(search, end))),
  );

  return rows.map(({ line, cell }) => {
    const shown = { line, title: cell("title"), supplier: cell("supplier") };
    try {
      const notice = cell("noticeDays");
      const input: ContractInput = {
        title: cell("title"),
        supplier: cell("supplier"),
        category: readOption(cell("category"), "Categoria", categoryNames, "OUTROS"),
        amount: cell("amount"),
        billing: readOption(cell("billing"), "Cobrança", billingNames, "MENSAL"),
        startsOn: readDate(cell("startsOn"), "Início"),
        endsOn: readDate(cell("endsOn"), "Fim"),
        noticeDays: /^\d+$/.test(notice) ? Number(notice) : NaN,
        autoRenews: readOption(cell("autoRenews"), "Renova sozinho", yesNo, false),
        ownerId: readOwner(cell("owner"), team),
      };
      const data = parseContract(actor, input);
      const key = keyOf(data.search, data.endsOn);
      const status = seen.has(key) ? ("REPETIDO" as const) : ("PRONTO" as const);
      seen.add(key);
      return { ...shown, status, data, message: null };
    } catch (error) {
      if (!(error instanceof AppError)) throw error;
      return { ...shown, status: "ERRO" as const, data: null, message: error.message };
    }
  });
}

export async function previewImport(actor: Actor, text: string) {
  assertCan(actor, "contract.manage");
  const rows = await checkRows(prisma, actor, text);
  const count = (status: (typeof rows)[number]["status"]) => rows.filter((row) => row.status === status).length;
  return {
    ready: count("PRONTO"),
    repeated: count("REPETIDO"),
    invalid: count("ERRO"),
    rows: rows.map(({ data, ...row }) => ({
      ...row,
      endsOn: data && toPlain(data.endsOn),
      decideBy: data && toPlain(data.decideBy),
      autoRenews: data?.autoRenews ?? null,
      amountCents: data?.amountCents ?? null,
      billing: data?.billing ?? null,
    })),
  };
}

export type ImportPreview = Awaited<ReturnType<typeof previewImport>>;

/** Grava tudo ou nada. */
export async function importContracts(actor: Actor, text: string): Promise<{ created: number; repeated: number }> {
  assertCan(actor, "contract.manage");
  assertNotDemo(actor);
  const { companyId, userId } = actor;
  return prisma.$transaction(
    async (tx) => {
      // Uma importação por vez em cada empresa: a segunda já enxerga o que a primeira gravou.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(7311, hashtext(${companyId}))`;
      const rows = await checkRows(tx, actor, text);
      const wrong = rows.filter((row) => row.status === "ERRO");
      if (wrong.length > 0)
        throw invalid(`Nada foi gravado. Corrija a linha ${wrong[0].line}: ${wrong[0].message}`);
      const fresh = rows.flatMap((row) => (row.status === "PRONTO" && row.data ? [{ id: randomUUID(), ...row.data }] : []));
      for (const ownerId of new Set(fresh.map((contract) => contract.ownerId))) await assertMember(tx, companyId, ownerId);
      if (fresh.length > 0) await assertRoom(tx, companyId, "contracts", fresh.length);
      await tx.contract.createMany({
        data: fresh.map((contract) => ({ ...contract, companyId, requestId: contract.id, createdById: userId })),
      });
      await tx.contractEvent.createMany({
        data: fresh.map(({ id }) => ({
          companyId, contractId: id, type: "CRIADO" as const, text: "Importado de uma planilha.", authorId: userId,
        })),
      });
      return { created: fresh.length, repeated: rows.length - fresh.length };
    },
    { maxWait: 10_000, timeout: 20_000 },
  );
}

/** Modelo com dois exemplos, para trocar pelos contratos da empresa. */
export function importTemplate(now = new Date()): string {
  const year = todayInSaoPaulo(now).slice(0, 4);
  const period = [formatPlainDate(`${year}-01-01`), formatPlainDate(`${year}-12-31`)];
  return toCsv([
    Object.values(columns),
    ["Exemplo: aluguel", "Imobiliária", "Imóvel", ...period, "60", "Sim", "", "3200,00", "por mês"],
    ["Exemplo: seguro", "Seguradora", "Seguros", ...period, "30", "Não", "", "1800,00", "por ano"],
  ]);
}
