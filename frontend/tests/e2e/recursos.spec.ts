import { readFile } from "node:fs/promises";
import { expect } from "@playwright/test";
import { addContract, createCompany, invite, newPerson, sideScroll, test } from "./helpers";

test("prazos vão para a agenda por arquivo e por link pessoal", async ({ page, browser }) => {
  await createCompany(page);
  await addContract(page);
  await page.goto("/agenda");
  await page.getByRole("link", { name: "Usar no Google ou Outlook" }).click();
  await expect(page.getByRole("heading", { name: "Google Agenda e Outlook" })).toBeVisible();
  expect(await sideScroll(page)).toBe(0);

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Baixar arquivo" }).click(),
  ]);
  expect(await readFile(await download.path(), "utf8")).toContain("SUMMARY:Decidir: Aluguel da loja");

  await page.getByRole("button", { name: "Criar link" }).click();
  const link = await page.getByLabel("Link da agenda").inputValue();
  const stranger = await newPerson(browser, page);
  const open = await stranger.request.get(link);
  expect(open.headers()["content-type"]).toContain("text/calendar");
  expect(await open.text()).toContain("Aluguel da loja");
  expect(await open.text()).not.toMatch(/3\.?200/);

  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Desativar link" }).click();
  await expect(page.getByRole("button", { name: "Desativar link" })).toHaveCount(0);
  expect((await stranger.request.get(link)).status()).toBe(404);
});

test("planilha é conferida, corrigida e importada sem duplicar", async ({ page, browser }) => {
  await createCompany(page);
  await page.goto("/contratos");
  await page.getByRole("link", { name: "Importar planilha" }).click();
  const header = "Nome;Fornecedor;Início;Fim;Dias de aviso;Renova sozinho;Valor";
  const file = page.getByLabel("Planilha em CSV");
  const pick = (text: string, name = "contratos.csv") =>
    file.setInputFiles({ name, mimeType: "text/csv", buffer: Buffer.from(text, "latin1") });

  await pick("PK", "contratos.xlsx");
  await expect(page.getByText(/Salvar como/)).toBeVisible();

  await pick(`${header}\nAluguel;São Bento;01/01/2099;31/12/2099;60;Sim;3.200,00\nSeguro;Porto;01/01/2099;31/02/2099;30;Não;`);
  await expect(page.getByText(/Linha 3/)).toBeVisible();
  await expect(page.getByRole("button", { name: /^Importar/ })).toBeDisabled();

  await pick(`${header}\nAluguel;São Bento;01/01/2099;31/12/2099;60;Sim;3.200,00\nSeguro;Porto;01/01/2099;31/12/2099;30;Não;`);
  await expect(page.getByRole("table", { name: "Conferência da planilha" })).toContainText("01/11/2099");
  expect(await sideScroll(page)).toBe(0);
  await page.getByRole("button", { name: "Importar 2 contratos" }).click();
  await expect(page.getByText("2 contratos importados.")).toBeVisible();
  await page.getByRole("link", { name: "Ver contratos" }).click();
  await expect(page.getByRole("list", { name: "Contratos" }).getByRole("listitem")).toHaveCount(2);

  const reader = await invite(browser, page, "LEITOR", "Bia");
  await reader.goto("/contratos");
  await expect(reader.getByRole("heading", { name: "Contratos" })).toBeVisible();
  await expect(reader.getByRole("link", { name: "Importar planilha" })).toHaveCount(0);
  await reader.goto("/contratos/importar");
  await expect(reader.getByRole("heading", { name: "Acesso restrito" })).toBeVisible();
});

test("renovar por menos que o pedido aparece como economia", async ({ page }) => {
  await createCompany(page);
  await addContract(page, { endsIn: 1, notice: 0 });
  await page.getByRole("button", { name: "Renovar" }).click();
  await page.getByLabel("Quanto o fornecedor pediu").fill("3.600,00");
  await page.getByRole("button", { name: "Confirmar renovação" }).click();
  await expect(page.getByText("R$ 3.600,00 por mês")).toBeVisible();
  // A economia começa no período novo: em dezembro, ele cai no ano seguinte.
  const start = new Date(Date.now() + 2 * 86_400_000).getFullYear();
  await page.goto(`/relatorios?ano=${start}`);
  await expect(page.getByRole("list", { name: "Economia obtida" })).toContainText("Aluguel da loja, negociação");
});
