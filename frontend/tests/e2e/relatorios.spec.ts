import { readFile } from "node:fs/promises";
import { expect } from "@playwright/test";
import { addContract, createCompany, invite, sideScroll, test } from "./helpers";

test("relatório mostra custos, troca de ano e baixa a planilha", async ({ page, browser }) => {
  await createCompany(page);
  await addContract(page);
  await page.getByRole("link", { name: "Relatórios" }).click();
  const year = new Date().getFullYear();
  await expect(page.getByRole("heading", { name: `Relatório de ${year}` })).toBeVisible();
  await expect(page.getByRole("list", { name: "Custo por categoria" })).toContainText("Imóvel, 1 contrato");
  await expect(page.getByRole("list", { name: "Maiores fornecedores" })).toContainText("Imobiliária São Bento");
  await page.getByText("Ver em tabela").click();
  await expect(page.getByRole("table", { name: "Custo por mês" }).getByRole("row")).toHaveCount(12);
  expect(await sideScroll(page)).toBe(0);

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("link", { name: "Baixar planilha" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("contratos.csv");
  expect(await readFile(await download.path(), "utf8")).toContain("Aluguel da loja;Imobiliária São Bento;Imóvel");

  await page.getByRole("link", { name: String(year + 1) }).click();
  await expect(page.getByRole("heading", { name: `Relatório de ${year + 1}` })).toBeVisible();

  const reader = await invite(browser, page, "LEITOR", "Bia");
  await reader.goto(`/relatorios?ano=${year}`);
  await expect(reader.getByRole("list", { name: "Contratos por categoria" })).toBeVisible();
  expect(await reader.content()).not.toMatch(/R\$|3\.200|320000/);
});
