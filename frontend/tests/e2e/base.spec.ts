import { expect, type Page } from "@playwright/test";
import { fillSignIn, fillSignUp, newEmail, newPerson, test } from "./helpers";

async function expectNoSideScroll(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBe(0);
}

test("administradora convida leitor e depois remove o acesso", async ({ page, browser }) => {
  await page.goto("/");
  await expectNoSideScroll(page);
  await page.getByRole("link", { name: "Criar conta" }).click();
  await fillSignUp(page, "Ana Lima", newEmail("ana"));
  await page.getByLabel("Nome da empresa").fill("Padaria Sol");
  await page.getByRole("button", { name: "Criar empresa" }).click();
  await expect(page.getByRole("heading", { name: "Padaria Sol" })).toBeVisible();
  await expect(page.getByText("Seu papel: Administrador")).toBeVisible();

  await page.getByRole("link", { name: "Equipe" }).click();
  await page.getByLabel("Papel").selectOption("LEITOR");
  await page.getByRole("button", { name: "Criar convite" }).click();
  const link = await page.getByLabel("Link do convite").inputValue();
  await expectNoSideScroll(page);

  const guest = await newPerson(browser, page);
  await guest.goto(link);
  await fillSignUp(guest, "Beto Reis", newEmail("beto"));
  await guest.getByRole("button", { name: "Entrar na equipe" }).click();
  await expect(guest.getByRole("heading", { name: "Padaria Sol" })).toBeVisible();
  await expect(guest.getByText("Seu papel: Leitor")).toBeVisible();
  await expect(guest.getByRole("link", { name: "Equipe" })).toHaveCount(0);
  await guest.goto("/equipe");
  await expect(guest.getByText("Você não tem acesso a esta página.")).toBeVisible();

  const late = await newPerson(browser, page);
  await late.goto(link);
  await expect(late.getByText("Este convite não está mais disponível.")).toBeVisible();

  await page.reload();
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Remover Beto Reis" }).click();
  await expect(page.getByText("Beto Reis")).toHaveCount(0);
  await guest.reload();
  await expect(guest).toHaveURL(/\/criar-empresa$/);
});

test("quem parou antes de criar a empresa continua de onde parou", async ({ page }) => {
  const email = newEmail("caio");
  await page.goto("/cadastrar");
  await fillSignUp(page, "Caio", email);
  await expect(page).toHaveURL(/\/criar-empresa$/);
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar$/);
  await page.goto("/painel");
  await expect(page).toHaveURL(/\/entrar$/);

  await fillSignIn(page, email, "senha-errada-1");
  await expect(page.getByText("E-mail ou senha incorretos.")).toBeVisible();
  await fillSignIn(page, email);
  await expect(page).toHaveURL(/\/criar-empresa$/);
});
