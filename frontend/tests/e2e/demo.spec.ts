import { expect } from "@playwright/test";
import { createCompany, sideScroll, test } from "./helpers";

test("conta demo abre com um clique e troca de papel", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar com a conta demo" }).first().click();
  await expect(page.getByRole("heading", { name: "Café Demonstração" })).toBeVisible();
  await expect(page.getByText("Seu papel: Administrador")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Decidir primeiro" })).toBeVisible();
  await expect(page.getByText("Custo por mês hoje")).toBeVisible();
  await page.getByText("Ver os próximos 12 meses").click();
  await expect(page.getByRole("list", { name: "Próximos 12 meses" })).toBeVisible();
  expect(await sideScroll(page)).toBe(0);

  await page.goto("/equipe");
  await page.getByRole("button", { name: "Criar convite" }).click();
  await expect(page.getByText("Isto fica desativado na demonstração.")).toBeVisible();

  await page.getByRole("button", { name: "Leitor", exact: true }).click();
  await expect(page.getByText("Seu papel: Leitor")).toBeVisible();
  await expect(page.locator("body")).not.toContainText("R$");
  await page.getByRole("link", { name: /Aluguel da loja Centro/ }).first().click();
  await expect(page.getByRole("heading", { name: "Dados do contrato" })).toBeVisible();
  await expect(page.locator("body")).not.toContainText("R$");
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  await expect(page.getByRole("button", { name: "Entrar com a conta demo" })).toBeVisible();
});

test("quem já tem conta não perde a sessão", async ({ page }) => {
  await createCompany(page);
  await expect(page.getByLabel("Demonstração")).toHaveCount(0);
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar com a conta demo" }).first().click();
  await expect(page.getByText("Você já entrou com a sua conta.")).toBeVisible();
  await page.getByRole("link", { name: "Ir para o meu painel" }).click();
  await expect(page.getByRole("heading", { name: "Padaria Sol" })).toBeVisible();
});

test("a página inicial calcula a data limite e mostra os planos", async ({ page }) => {
  await page.goto("/");
  expect(await sideScroll(page)).toBe(0);
  const slider = page.getByRole("slider", { name: "Arraste para andar no ano" });
  // Antes de a página terminar de carregar, a animação ainda move o controle.
  await expect(async () => {
    await slider.fill("0");
    await expect(page.getByText("1 de janeiro", { exact: true })).toBeVisible({ timeout: 500 });
  }).toPass({ timeout: 10_000 });
  await expect(page.getByText("Nada para decidir agora")).toBeVisible();
  await slider.fill("229");
  await expect(page.getByText("Decidir hoje")).toBeVisible();
  await slider.fill("230");
  await expect(page.getByText("1 prazo perdido")).toBeVisible();
  await page.getByRole("button", { name: "Clínica" }).click();
  await expect(page.getByRole("list", { name: "Custo por categoria, Clínica" })).toContainText("Equipamentos, 41%");
  await page.getByLabel("O contrato termina em").fill("2099-12-31");
  await page.getByLabel("Dias de aviso").fill("60");
  await page.getByLabel("Valor por mês").fill("1.000,00");
  await expect(page.getByText("01/11/2099")).toBeVisible();
  await expect(page.getByText("R$ 12.000,00")).toBeVisible();
  await page.getByLabel("Dias de aviso").fill("abc");
  await expect(page.getByText(/Preencha uma data de fim/)).toBeVisible();
  await page.getByRole("button", { name: "Seguro" }).click();
  await expect(page.getByLabel("Dias de aviso")).toHaveValue("45");
  await expect(page.getByRole("heading", { name: "Grátis" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pro", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Empresa", exact: true })).toBeVisible();
  expect(await sideScroll(page)).toBe(0);
});
