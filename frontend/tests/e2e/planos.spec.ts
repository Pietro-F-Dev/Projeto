import { expect } from "@playwright/test";
import { addContract, createCompany, sideScroll, test } from "./helpers";

test("o plano Grátis para na segunda pessoa, e trocar de plano libera", async ({ page }) => {
  await createCompany(page);
  await page.goto("/equipe");
  await page.getByRole("button", { name: "Criar convite" }).click();
  await expect(page.getByLabel("Link do convite")).toBeVisible();
  await page.getByRole("button", { name: "Criar convite" }).click();
  await expect(page.getByText(/O plano Grátis vai até 2 pessoas/)).toBeVisible();

  await page.goto("/empresa");
  await expect(page.getByText("2 de 2")).toBeVisible();
  expect(await sideScroll(page)).toBe(0);
  await page.getByRole("button", { name: "Usar o Pro" }).click();
  await expect(page.getByText("2 de 10")).toBeVisible();
  await page.goto("/equipe");
  await page.getByRole("button", { name: "Criar convite" }).click();
  await expect(page.getByText(/O plano Grátis/)).toHaveCount(0);
  await expect(page.getByLabel("Link do convite")).toBeVisible();
});

test("os primeiros passos avançam com o uso e podem ser dispensados", async ({ page }) => {
  await createCompany(page);
  await expect(page.getByRole("heading", { name: /Primeiros passos 0 de 3/ })).toBeVisible();
  await addContract(page);
  await page.goto("/painel");
  await expect(page.getByRole("heading", { name: /Primeiros passos 1 de 3/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Feito: ?Cadastrar um contrato/ })).toBeVisible();
  await page.getByRole("button", { name: "Dispensar" }).click();
  await expect(page.getByRole("heading", { name: /Primeiros passos/ })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(/Seu papel/)).toBeVisible();
  await expect(page.getByRole("heading", { name: /Primeiros passos/ })).toHaveCount(0);
});
