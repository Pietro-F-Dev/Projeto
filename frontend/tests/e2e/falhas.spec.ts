import { expect } from "@playwright/test";
import { createCompany, fillSignIn, fillSignUp, newEmail, newPerson, PASSWORD, test } from "./helpers";

test.describe("antes de o JavaScript carregar", () => {
  test.use({ javaScriptEnabled: false });
  test("a senha nunca vai para o endereço", async ({ page }) => {
    for (const [path, button] of [["/entrar", "Entrar"], ["/cadastrar", "Criar conta"]]) {
      await page.goto(path);
      if (path === "/cadastrar") await page.getByLabel("Seu nome").fill("Ana");
      await page.getByLabel("E-mail").fill("ana@exemplo.test");
      await page.getByLabel("Senha").fill(PASSWORD);
      await page.getByRole("button", { name: button, exact: true }).click();
      await page.waitForLoadState();
      expect(page.url()).not.toContain("senha");
    }
  });
});

test("falha ao sair é avisada", async ({ page }) => {
  await createCompany(page);
  await page.route("**/api/auth/sign-out", (route) => route.fulfill({ status: 500, body: "{}" }));
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page.getByText("Não foi possível sair. Tente de novo.")).toBeVisible();
  await expect(page).toHaveURL(/\/painel$/);
});

test("falha do servidor não culpa a senha", async ({ page }) => {
  await page.route("**/api/auth/sign-in/email", (route) => route.fulfill({ status: 500, body: "{}" }));
  await page.goto("/entrar");
  await fillSignIn(page, "ana@exemplo.test");
  await expect(page.getByText("Não foi possível entrar agora. Tente de novo em instantes.")).toBeVisible();
});

test("erros inesperados aparecem em português", async ({ page, context }) => {
  await page.goto("/endereco-que-nao-existe");
  await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
  await createCompany(page);
  await page.getByRole("link", { name: "Equipe" }).click();
  await page.getByRole("button", { name: "Criar convite" }).waitFor();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Criar convite" }).click();
  await expect(page.getByRole("heading", { name: "Algo deu errado" })).toBeVisible();
});

test("quem já tem conta entra pelo convite e não o perde", async ({ page, browser }) => {
  await createCompany(page);
  await page.getByRole("link", { name: "Equipe" }).click();
  await page.getByRole("button", { name: "Criar convite" }).click();
  const link = await page.getByLabel("Link do convite").inputValue();

  const email = newEmail("duda");
  const guest = await newPerson(browser, page);
  await guest.goto("/cadastrar");
  await fillSignUp(guest, "Duda", email);
  await guest.getByRole("button", { name: "Sair" }).click();
  await expect(guest).toHaveURL(/\/entrar$/);

  await guest.goto(link);
  await guest.getByRole("link", { name: "Entre" }).click();
  // Espera a troca de tela: antes disso, os campos visíveis ainda são os do cadastro.
  await guest.getByRole("button", { name: "Entrar", exact: true }).waitFor();
  await fillSignIn(guest, email);
  await guest.getByRole("button", { name: "Entrar na equipe" }).click();
  await expect(guest.getByText("Seu papel: Gestor")).toBeVisible();
});

test("erro de validação mantém o que foi digitado", async ({ page }) => {
  await createCompany(page);
  await page.getByRole("link", { name: "Empresa" }).click();
  await page.getByLabel("Nome da empresa").fill("   ");
  await page.getByLabel("Telefone").fill("11 98765-4321");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText("Informe um nome com até 80 caracteres.")).toBeVisible();
  await expect(page.getByLabel("Telefone")).toHaveValue("11 98765-4321");
});
