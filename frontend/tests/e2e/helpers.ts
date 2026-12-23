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
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

export async function createCompany(page: Page, name = "TechFix") {
  await page.goto("/cadastrar");
  await fillSignUp(page, "Ana Dona", newEmail("ana"));
  await page.getByLabel("Nome da assistência").fill(name);
  await page.getByRole("button", { name: "Criar empresa" }).click();
  await page.getByText("Seu papel: Dono").waitFor();
}

/** Cria um convite pela tela e devolve a página da pessoa que entrou na equipe. */
export async function inviteTech(browser: Browser, owner: Page, name = "Beto Técnico") {
  await owner.goto("/equipe");
  await owner.getByRole("button", { name: "Criar convite" }).click();
  const link = await owner.getByLabel("Link do convite").inputValue();
  const tech = await newPerson(browser, owner);
  await tech.goto(link);
  await fillSignUp(tech, name, newEmail("tecnico"));
  await tech.getByRole("button", { name: "Entrar na equipe" }).click();
  await tech.getByText("Seu papel: Técnico").waitFor();
  return tech;
}

export async function fillDevice(page: Page, model = "iPhone 12") {
  await page.getByLabel("Tipo de aparelho").fill("Celular");
  await page.getByLabel("Marca").fill("Apple");
  await page.getByLabel("Modelo").fill(model);
  await page.getByLabel("Defeito relatado").fill("Tela trincada");
}

export async function openOrder(page: Page, number = 1) {
  await page.goto("/ordens/nova");
  await page.getByLabel("Nome do cliente").fill("João Conceição");
  await page.getByLabel("Telefone").fill("(11) 98765-4321");
  await fillDevice(page);
  await page.getByRole("button", { name: "Abrir ordem" }).click();
  await page.getByRole("heading", { name: `Ordem nº ${number}` }).waitFor();
}

export async function sideScroll(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}
