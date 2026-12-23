import { expect, type Page } from "@playwright/test";
import { fillSignIn, fillSignUp, newEmail, newPerson, test } from "./helpers";

async function expectNoSideScroll(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBe(0);
}

test("dona convida técnico e depois remove o acesso", async ({ page, browser }) => {
  await page.goto("/");
  await expectNoSideScroll(page);
  await page.getByRole("link", { name: "Criar conta" }).click();
  await fillSignUp(page, "Ana Dona", newEmail("ana"));
  await page.getByLabel("Nome da assistência").fill("TechFix");
  await page.getByRole("button", { name: "Criar empresa" }).click();
  await expect(page.getByRole("heading", { name: "TechFix" })).toBeVisible();
  await expect(page.getByText("Seu papel: Dono")).toBeVisible();

  await page.getByRole("link", { name: "Equipe" }).click();
  await page.getByLabel("Papel").selectOption("TECNICO");
  await page.getByRole("button", { name: "Criar convite" }).click();
  const link = await page.getByLabel("Link do convite").inputValue();
  await expectNoSideScroll(page);

  const tech = await newPerson(browser, page);
  await tech.goto(link);
  await fillSignUp(tech, "Beto Técnico", newEmail("beto"));
  await tech.getByRole("button", { name: "Entrar na equipe" }).click();
  await expect(tech.getByRole("heading", { name: "TechFix" })).toBeVisible();
  await expect(tech.getByText("Seu papel: Técnico")).toBeVisible();
  await expect(tech.getByRole("link", { name: "Equipe" })).toHaveCount(0);
  await tech.goto("/equipe");
  await expect(tech.getByText("Você não tem acesso a esta página.")).toBeVisible();

  const late = await newPerson(browser, page);
  await late.goto(link);
  await expect(late.getByText("Este convite não está mais disponível.")).toBeVisible();

  await page.reload();
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Remover Beto Técnico" }).click();
  await expect(page.getByText("Beto Técnico")).toHaveCount(0);
  await tech.reload();
  await expect(tech).toHaveURL(/\/criar-empresa$/);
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
