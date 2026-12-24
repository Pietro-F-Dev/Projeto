import { expect } from "@playwright/test";
import { addContract, createCompany, fillContract, invite, sideScroll, test } from "./helpers";

test("reajuste previsto entra na comparação com as propostas e avisa se o pedido passa dele", async ({ page, browser }) => {
  await createCompany(page);
  await page.goto("/contratos/novo");
  await fillContract(page);
  await expect(page.getByLabel("Percentual do reajuste")).toHaveCount(0);
  await page.getByLabel("Reajuste na renovação").selectOption("Percentual fixo");
  await page.getByLabel("Percentual do reajuste").fill("5");
  await page.getByRole("button", { name: "Cadastrar contrato" }).click();
  await expect(page.getByText("5% fixo")).toBeVisible();
  // 3.200 com 5%: 3.360 por mês, 40.320 por ano.
  const list = page.getByRole("list", { name: "Custo em um ano" });
  await expect(list).toContainText(/40\.320,00/);

  await page.getByRole("button", { name: "Nova proposta" }).click();
  await page.getByLabel("Quem fez a proposta").fill("Imóveis Ipê");
  await page.getByLabel("Valor da proposta").fill("3.000,00");
  await page.getByRole("button", { name: "Guardar proposta" }).click();
  await expect(list.getByRole("listitem").first()).toContainText("Imóveis Ipê");
  await expect(list).toContainText(/Economiza R\$\s4\.320,00 por ano/);
  expect(await sideScroll(page)).toBe(0);

  await page.getByRole("button", { name: "Renovar", exact: true }).click();
  await page.getByLabel(/Quanto o fornecedor pediu/).fill("3.500,00");
  await expect(page.getByText(/R\$\s140,00 por mês acima do reajuste previsto/)).toBeVisible();
  await page.getByRole("button", { name: "Cancelar" }).click();

  const reader = await invite(browser, page, "LEITOR", "Bia");
  await page.goto("/contratos");
  await page.getByRole("link", { name: /Aluguel da loja/ }).first().click();
  await page.getByRole("heading", { name: "Dados do contrato" }).waitFor();
  await reader.goto(page.url());
  await expect(reader.getByRole("heading", { name: "Dados do contrato" })).toBeVisible();
  await expect(reader.getByRole("list", { name: "Custo em um ano" })).toHaveCount(0);
  await expect(reader.getByText("Imóveis Ipê")).toHaveCount(0);
  await expect(reader.getByRole("link", { name: "Carta de aviso" })).toHaveCount(0);
  await reader.goto(`${page.url()}/carta`);
  await expect(reader.getByText("Atenciosamente")).toHaveCount(0);

  await page.getByRole("button", { name: "Excluir proposta de Imóveis Ipê" }).click();
  await page.getByRole("button", { name: "Confirmar exclusão" }).click();
  await expect(list).not.toContainText("Imóveis Ipê");
});

test("carta sai pronta, pode ser editada e imprime só o texto", async ({ page }) => {
  await createCompany(page);
  await addContract(page);
  await page.getByRole("link", { name: "Carta de aviso" }).click();
  const letter = page.getByLabel("Texto da carta");
  await expect(letter).toHaveValue(/Imobiliária São Bento[\s\S]*Padaria Sol não renovará/);
  await page.getByRole("link", { name: "Renegociar" }).click();
  await expect(letter).toHaveValue(/rever as condições de renovação/);
  expect(await sideScroll(page)).toBe(0);

  await letter.fill("Texto combinado por telefone.");
  await page.emulateMedia({ media: "print" });
  const paper = page.getByText("Texto combinado por telefone.").last();
  await expect(paper).toBeVisible();
  // Uma animação de entrada recomeçaria aqui, e a folha sairia em branco.
  await expect(paper).toHaveCSS("animation-name", "none");
  await expect(letter).toBeHidden();
  await expect(page.getByRole("heading", { name: "Carta de aviso" })).toBeHidden();
});
