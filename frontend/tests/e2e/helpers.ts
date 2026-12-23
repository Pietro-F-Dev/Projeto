import { randomInt, randomUUID } from "node:crypto";
import { addDays, todayInSaoPaulo } from "@vigente/backend/domain/dates";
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

export async function createCompany(page: Page, name = "Padaria Sol") {
  await page.goto("/cadastrar");
  await fillSignUp(page, "Ana Lima", newEmail("ana"));
  await page.getByLabel("Nome da empresa").fill(name);
  await page.getByRole("button", { name: "Criar empresa" }).click();
  await page.getByText("Seu papel: Administrador").waitFor();
}

/** Cria um convite pela tela e devolve a página da pessoa que entrou na equipe. */
export async function invite(browser: Browser, admin: Page, role: "GESTOR" | "LEITOR", name: string) {
  await admin.goto("/equipe");
  await admin.getByLabel("Papel").selectOption(role);
  await admin.getByRole("button", { name: "Criar convite" }).click();
  const link = await admin.getByLabel("Link do convite").inputValue();
  const person = await newPerson(browser, admin);
  await person.goto(link);
  await fillSignUp(person, name, newEmail("convidado"));
  await person.getByRole("button", { name: "Entrar na equipe" }).click();
  await person.getByText(/Seu papel/).waitFor();
  return person;
}

export const daysFromNow = (days: number) => addDays(todayInSaoPaulo(), days);

export async function fillContract(page: Page, { title = "Aluguel da loja", endsIn = 40, notice = 30 } = {}) {
  await page.getByLabel("Nome do contrato").fill(title);
  await page.getByLabel("Fornecedor").fill("Imobiliária São Bento");
  await page.getByLabel("Valor em reais").fill("3.200,00");
  await page.getByLabel("Início").fill(daysFromNow(endsIn - 364));
  await page.getByLabel("Fim", { exact: true }).fill(daysFromNow(endsIn));
  await page.getByLabel("Dias de aviso").fill(String(notice));
}

export async function addContract(page: Page, options?: Parameters<typeof fillContract>[1]) {
  await page.goto("/contratos/novo");
  await fillContract(page, options);
  await page.getByRole("button", { name: "Cadastrar contrato" }).click();
  await page.getByRole("heading", { name: "Dados do contrato" }).waitFor();
}

export async function sideScroll(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}
