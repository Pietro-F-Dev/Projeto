import { expect } from "@playwright/test";
import { createCompany, sideScroll, test } from "./helpers";

test("conta demo abre com um clique e troca de papel", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Entrar com a conta demo" }).first().click();
  await expect(page.getByRole("heading", { name: "Oficina Demonstração" })).toBeVisible();
  await expect(page.getByText("Seu papel: Dono")).toBeVisible();
  await expect(page.getByRole("heading", { name: /Em conserto/ })).toBeVisible();
  expect(await sideScroll(page)).toBe(0);

  await page.goto("/equipe");
  await page.getByRole("button", { name: "Criar convite" }).click();
  await expect(page.getByText("Isto fica desativado na demonstração.")).toBeVisible();

  await page.getByRole("button", { name: "Técnico", exact: true }).click();
  await expect(page.getByText("Seu papel: Técnico")).toBeVisible();
  await page.goto("/ordens/1001");
  await expect(page.getByText("Dona Neide")).toBeVisible();
  await expect(page.getByText(/90000/)).toHaveCount(0);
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
  await expect(page.getByRole("heading", { name: "TechFix" })).toBeVisible();
});

test("página inicial mostra serviços e planos", async ({ page }) => {
  await page.goto("/");
  expect(await sideScroll(page)).toBe(0);
  await page.getByRole("tab", { name: "Troca de bateria" }).click();
  await expect(page.getByRole("tabpanel")).toContainText("Bateria nova");
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Conector de carga" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { name: "Grátis" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Pro" })).toBeVisible();
  expect(await sideScroll(page)).toBe(0);
});
