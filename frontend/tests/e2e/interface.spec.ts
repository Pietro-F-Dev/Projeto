import { expect } from "@playwright/test";
import { addContract, createCompany, sideScroll, test } from "./helpers";

test("tema escuro vale no site todo e continua depois de recarregar", async ({ page }) => {
  const html = page.locator("html");
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.goto("/");
  const light = await background();
  await page.getByRole("button", { name: "Usar tema escuro" }).click();
  await expect(html).toHaveClass(/dark/);
  await expect.poll(background).not.toBe(light);
  await createCompany(page);
  await page.reload();
  await expect(html).toHaveClass(/dark/);
  await page.getByRole("button", { name: "Usar tema claro" }).click();
  await expect(html).not.toHaveClass(/dark/);
  await expect.poll(background).toBe(light);
});

test("busca rápida abre contratos e páginas pelo teclado", async ({ page }) => {
  await createCompany(page);
  await addContract(page);
  await page.goto("/painel");
  await page.getByRole("button", { name: "Busca rápida" }).click();
  const field = page.getByRole("combobox", { name: "Contrato, fornecedor ou página" });
  await expect(field).toBeFocused();
  // Sem acento e em maiúsculas, como na busca da lista.
  await field.fill("SAO BENTO");
  await expect(page.getByRole("option", { name: /Aluguel da loja/ })).toBeVisible();
  expect(await sideScroll(page)).toBe(0);
  await field.press("Enter");
  await expect(page.getByRole("heading", { name: "Aluguel da loja" })).toBeVisible();

  await page.keyboard.press("Control+k");
  await field.fill("relat");
  await field.press("Enter");
  await expect(page.getByRole("heading", { name: /^Relatório de/ })).toBeVisible();

  await page.keyboard.press("Control+k");
  await field.fill("xyzw");
  await expect(page.getByText("Nada encontrado.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(field).toBeHidden();
});

test("cada gravação mostra um aviso", async ({ page }) => {
  await createCompany(page);
  await addContract(page);
  await expect(page.getByText("Cadastro concluído.")).toBeVisible();
  await page.getByRole("button", { name: "Nova nota" }).click();
  await page.getByLabel("Nova nota").fill("Ligar para a imobiliária");
  await page.getByRole("button", { name: "Adicionar nota" }).click();
  await expect(page.getByText("Nota guardada.")).toBeVisible();
  // O aviso do cadastro é mostrado uma vez só.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Dados do contrato" })).toBeVisible();
  await expect(page.getByText("Cadastro concluído.")).toHaveCount(0);
});
