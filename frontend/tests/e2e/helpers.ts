import { randomInt, randomUUID } from "node:crypto";
import { test as base, type Browser, type Page } from "@playwright/test";

export const PASSWORD = "senha-de-teste-1";

// Cada pessoa simulada usa uma conexão própria, para não esbarrar no limite de tentativas.
const connection = () => ({ "x-forwarded-for": `203.0.${randomInt(1, 255)}.${randomInt(1, 255)}` });
export const newEmail = (who: string) => `${who}-${randomUUID()}@exemplo.test`;

export const test = base.extend({
  extraHTTPHeaders: async ({}, provide) => provide(connection()),
});

export async function newPerson(browser: Browser, page: Page) {
  const context = await browser.newContext({
    viewport: page.viewportSize(),
    extraHTTPHeaders: connection(),
  });
  return context.newPage();
}

export async function fillSignUp(page: Page, name: string, email: string) {
  await page.getByLabel("Seu nome").fill(name);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).click();
}

export async function fillSignIn(page: Page, email: string, password = PASSWORD) {
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
}

export async function createCompany(page: Page, name = "TechFix") {
  await page.goto("/cadastrar");
  await fillSignUp(page, "Ana Dona", newEmail("ana"));
  await page.getByLabel("Nome da assistência").fill(name);
  await page.getByRole("button", { name: "Criar empresa" }).click();
  await page.getByText("Seu papel: Dono").waitFor();
}
