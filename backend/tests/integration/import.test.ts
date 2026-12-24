import { beforeEach, expect, test } from "vitest";
import { toCsv } from "../../src/domain/csv";
import { DEMO_COMPANY_ID } from "../../src/domain/demo";
import { getContract } from "../../src/server/contracts";
import { prisma } from "../../src/server/db";
import { importContracts, importTemplate, previewImport } from "../../src/server/import";
import { exportContracts } from "../../src/server/reports";
import { addContract, createCompanyWith, joinCompany, resetDb } from "./helpers";

beforeEach(resetDb);
const header = ["Nome", "Fornecedor", "Categoria", "Início", "Fim", "Dias de aviso", "Renova sozinho", "Responsável", "Valor", "Cobrança"];
const good = ["Aluguel", "São Bento", "Imóvel", "01/01/2027", "31/12/2027", "60", "Sim", "", "R$ 3.200,00", "por mês"];
const sheet = (...rows: string[][]) => toCsv([header, ...rows]);
const change = (values: Record<number, string>) => good.map((cell, i) => values[i] ?? cell);

test("confere sem gravar, e depois grava com histórico", async () => {
  const { actor, user } = await createCompanyWith("GESTOR");
  const text = sheet(change({ 7: "pessoa" }), change({ 0: "Seguro", 2: "", 6: "não", 8: "", 9: "anual" }));
  const preview = await previewImport(actor, text);
  expect(preview).toMatchObject({ ready: 2, repeated: 0, invalid: 0 });
  expect(preview.rows[0]).toMatchObject({ line: 2, title: "Aluguel", decideBy: "2027-11-01", status: "PRONTO" });
  expect(await prisma.contract.count()).toBe(0);

  expect(await importContracts(actor, text)).toEqual({ created: 2, repeated: 0 });
  const [rent, insurance] = await prisma.contract.findMany({ orderBy: { title: "asc" }, include: { events: true } });
  expect(rent).toMatchObject({ amountCents: 320000, billing: "MENSAL", autoRenews: true, ownerId: user.id, search: "aluguel sao bento" });
  expect(rent.events).toMatchObject([{ type: "CRIADO", text: "Importado de uma planilha.", authorId: user.id }]);
  expect(insurance).toMatchObject({ category: "OUTROS", amountCents: null, billing: "ANUAL", autoRenews: false });
  await getContract(actor, rent.id);
});

test("um erro em uma linha impede a gravação de todas e diz onde está", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const text = sheet(
    good, change({ 4: "31/02/2027" }), change({ 2: "Foguetes" }), change({ 7: "Ninguém" }), change({ 5: "" }),
    change({ 8: "1,250.00" }), change({ 6: "talvez" }), change({ 0: "" }), change({ 9: "por semana" }),
  );
  const preview = await previewImport(actor, text);
  expect(preview).toMatchObject({ ready: 1, invalid: 8 });
  const message = (i: number) => preview.rows[i].message;
  expect(message(1)).toContain("31/12/2027");
  expect(message(2)).toContain("Foguetes");
  expect(message(3)).toContain("Ninguém");
  expect(message(4)).toContain("dias de aviso");
  await expect(importContracts(actor, text)).rejects.toMatchObject({ code: "INVALID" });
  expect(await prisma.contract.count()).toBe(0);
});

test("reenviar a planilha, ou a exportada pelo sistema, não duplica", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  await addContract(actor);
  await addContract(actor, { title: "=Fórmula", amount: "" });
  expect(await previewImport(actor, await exportContracts(actor))).toMatchObject({ ready: 0, repeated: 2, invalid: 0 });
  const text = sheet(good, good);
  const results = await Promise.all([importContracts(actor, text), importContracts(actor, text)]);
  expect(results.map((result) => result.created).sort()).toEqual([0, 1]);
  expect(await prisma.contract.count()).toBe(3);
});

test("arquivo que não serve explica o que fazer", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  await expect(previewImport(actor, "Nome;Valor\nA;1")).rejects.toThrow(/Fornecedor/);
  await expect(previewImport(actor, "")).rejects.toMatchObject({ code: "INVALID" });
  await expect(previewImport(actor, sheet())).rejects.toMatchObject({ code: "INVALID" });
  await expect(previewImport(actor, sheet(...Array(501).fill(good)))).rejects.toThrow(/500/);
  expect(await previewImport(actor, importTemplate())).toMatchObject({ ready: 2, invalid: 0 });
});

test("leitor não importa, a demonstração não grava e a outra empresa não aparece", async () => {
  const { actor } = await createCompanyWith("ADMIN");
  const { actor: other } = await createCompanyWith("ADMIN");
  await importContracts(other, sheet(good));
  expect(await previewImport(actor, sheet(good))).toMatchObject({ ready: 1, repeated: 0 });
  const reader = { ...actor, userId: (await joinCompany(actor, "LEITOR")).id, role: "LEITOR" as const };
  await expect(previewImport(reader, sheet(good))).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(importContracts(reader, sheet(good))).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(importContracts({ ...actor, companyId: DEMO_COMPANY_ID }, sheet(good))).rejects.toMatchObject({ code: "FORBIDDEN" });
});
