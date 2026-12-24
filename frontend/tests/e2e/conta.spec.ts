import { expect } from "@playwright/test";
import { addContract, createCompany, fillSignIn, invite, PASSWORD, sideScroll, test } from "./helpers";

test("troca nome e senha, e a senha antiga deixa de valer", async ({ page }) => {
  await createCompany(page);
  await page.getByRole("link", { name: "Minha conta" }).click();
  const email = await page.locator("main").getByText(/@exemplo\.test/).innerText();
  await page.getByLabel("Seu nome").fill("Ana Souza");
  await page.getByRole("button", { name: "Salvar nome" }).click();
  await expect(page.getByText("Nome alterado.")).toBeVisible();

  await page.getByLabel("Senha atual").fill("errada-12345");
  await page.getByLabel("Senha nova").fill("outra-senha-1");
  await page.getByRole("button", { name: "Alterar senha" }).click();
  await expect(page.getByText("A senha atual não confere.")).toBeVisible();
  await expect(page.getByLabel("Senha nova")).toHaveValue("outra-senha-1");
  await page.getByLabel("Senha atual").fill(PASSWORD);
  await page.getByRole("button", { name: "Alterar senha" }).click();
  await expect(page.getByText("Senha alterada.")).toBeVisible();
  expect(await sideScroll(page)).toBe(0);

  await page.getByRole("button", { name: "Sair" }).click();
  await page.waitForURL(/entrar/);
  await fillSignIn(page, email);
  await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible();
  await fillSignIn(page, email, "outra-senha-1");
  await expect(page.getByText(/Seu papel/)).toBeVisible();
});

test("excluir a empresa pede o nome e a senha, e leva a conta junto", async ({ page }) => {
  await createCompany(page);
  await addContract(page);
  await page.goto("/empresa");
  await page.getByText("Excluir a empresa", { exact: true }).click();
  await page.getByLabel(/Para confirmar/).fill("Outra");
  await page.getByLabel("Sua senha").fill(PASSWORD);
  await page.getByLabel("Excluir também a minha conta").check();
  await page.getByRole("button", { name: "Excluir a empresa para sempre" }).click();
  await expect(page.getByText(/não é igual ao da empresa/)).toBeVisible();
  await page.getByLabel(/Para confirmar/).fill("Padaria Sol");
  await page.getByRole("button", { name: "Excluir a empresa para sempre" }).click();
  await expect(page.getByRole("heading", { name: "Saiba até quando dá para decidir." })).toBeVisible();
  await page.goto("/painel");
  await expect(page).toHaveURL(/\/entrar/);
});

test("quem foi convidado exclui a própria conta", async ({ page, browser }) => {
  await createCompany(page);
  const reader = await invite(browser, page, "LEITOR", "Bia");
  await reader.goto("/conta");
  await reader.getByText("Excluir minha conta", { exact: true }).click();
  await reader.getByLabel("Sua senha").fill(PASSWORD);
  await reader.getByRole("button", { name: "Excluir minha conta para sempre" }).click();
  await expect(reader.getByRole("heading", { name: "Saiba até quando dá para decidir." })).toBeVisible();
  await page.goto("/equipe");
  await expect(page.getByText("Ana Lima")).toBeVisible();
  await expect(page.getByText("Bia")).toHaveCount(0);
});

test("a privacidade abre pela página inicial", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Privacidade" }).click();
  await expect(page.getByRole("heading", { name: "O que é guardado" })).toBeVisible();
  expect(await sideScroll(page)).toBe(0);
});
