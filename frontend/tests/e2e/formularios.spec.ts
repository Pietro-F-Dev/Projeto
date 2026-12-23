import { expect, type Page } from "@playwright/test";
import { createCompany, fillDevice, openOrder, test } from "./helpers";

const saveDiagnosis = async (page: Page, text: string) => {
  await page.getByLabel("Diagnóstico", { exact: true }).fill(text);
  await page.getByRole("button", { name: "Salvar diagnóstico" }).click();
};
const addNote = async (page: Page, text: string) => {
  await page.getByLabel("Nova nota").fill(text);
  await page.getByRole("button", { name: "Adicionar nota" }).click();
};

test("diagnóstico do colega não é apagado sem aviso, e o texto digitado fica", async ({ page, context }) => {
  await createCompany(page);
  await openOrder(page);
  const other = await context.newPage();
  await other.goto("/ordens/1");
  const history = page.getByRole("list", { name: "Histórico" });

  await saveDiagnosis(other, "Texto do colega");
  await expect(other.getByRole("list", { name: "Histórico" }).getByText("Texto do colega")).toBeVisible();

  // A nota atualiza a página, mas não pode autorizar a gravação do texto antigo.
  const field = page.getByLabel("Diagnóstico", { exact: true });
  await field.fill("Meu texto");
  await addNote(page, "Uma nota");
  await expect(history.getByText("Uma nota")).toBeVisible();
  await expect(page.getByText("O diagnóstico mudou enquanto você escrevia.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Salvar diagnóstico" })).toBeDisabled();
  await expect(field).toHaveValue("Meu texto");
  await page.getByRole("button", { name: "Continuar com o meu" }).click();
  await page.getByRole("button", { name: "Salvar diagnóstico" }).click();
  await expect(history.getByText("Meu texto")).toBeVisible();

  // Sem nada digitado, o campo acompanha a versão atual.
  await addNote(other, "Outra nota");
  await expect(other.getByLabel("Diagnóstico", { exact: true })).toHaveValue("Meu texto");
});

test("conflito em outro campo não obriga a digitar de novo", async ({ page, context }) => {
  await createCompany(page);
  await openOrder(page);
  const other = await context.newPage();
  await other.goto("/ordens/1");
  await other.getByRole("button", { name: "Iniciar análise" }).click();
  await expect(other.getByTestId("status")).toHaveText("Em análise");

  await saveDiagnosis(page, "Texto longo");
  await expect(page.getByText("Outra pessoa alterou esta ordem.")).toBeVisible();
  await expect(page.getByTestId("status")).toHaveText("Em análise");
  await page.getByRole("button", { name: "Salvar diagnóstico" }).click();
  await expect(page.getByRole("list", { name: "Histórico" }).getByText("Texto longo")).toBeVisible();
});

test("nota que falhou continua no campo", async ({ page, context }) => {
  await createCompany(page);
  await openOrder(page);
  await addNote(page, "Primeira");
  await expect(page.getByRole("list", { name: "Histórico" }).getByText("Primeira")).toBeVisible();
  await context.setOffline(true);
  await addNote(page, "Segunda");
  await expect(page.getByText("Sem conexão.")).toBeVisible();
  await expect(page.getByLabel("Nova nota")).toHaveValue("Segunda");
  await context.setOffline(false);
});

test("falha do servidor não apaga a entrada nem duplica a ordem", async ({ page }) => {
  await createCompany(page);
  await page.goto("/ordens/nova");
  const typed = { "Nome do cliente": "Carla", Telefone: "11 98765-4321", "E-mail (opcional)": "c@exemplo.test",
    "Número de série (opcional)": "ZX9", "Acessórios entregues (opcional)": "Capa" };
  for (const [label, value] of Object.entries(typed)) await page.getByLabel(label).fill(value);
  await fillDevice(page);
  await page.waitForTimeout(800); // espera a sugestão de clientes, que usa o mesmo endereço
  let lost = false;
  await page.route("**/ordens/nova", async (route) => {
    if (route.request().method() !== "POST" || lost) return route.continue();
    lost = true;
    await route.fetch({ maxRedirects: 0 }); // o servidor grava, mas a resposta se perde
    await route.fulfill({ status: 500, body: "erro" });
  });
  await page.getByRole("button", { name: "Abrir ordem" }).click();
  await expect(page.getByText("Não foi possível concluir.")).toBeVisible();
  for (const [label, value] of Object.entries(typed)) await expect(page.getByLabel(label)).toHaveValue(value);
  await expect(page.getByLabel("Defeito relatado")).toHaveValue("Tela trincada");
  await page.getByRole("button", { name: "Abrir ordem" }).click();
  await expect(page.getByRole("heading", { name: "Ordem nº 1" })).toBeVisible();
});

test("botões esperam a página carregar, para não pular a confirmação", async ({ page, browser }) => {
  await createCompany(page);
  await openOrder(page);
  const context = await browser.newContext({
    storageState: await page.context().storageState(),
    javaScriptEnabled: false,
  });
  const slow = await context.newPage();
  await slow.goto(page.url());
  await expect(slow.getByRole("button", { name: "Iniciar análise" })).toBeDisabled();
  await expect(slow.getByRole("button", { name: "Adicionar nota" })).toBeDisabled();
  await context.close();
});

test("voltar ao painel depois de abrir a ordem mostra a ordem", async ({ page }) => {
  await createCompany(page);
  await page.getByRole("link", { name: "Nova ordem" }).click();
  await page.getByLabel("Nome do cliente").fill("Carla");
  await page.getByLabel("Telefone").fill("11 98765-4321");
  await fillDevice(page);
  await page.getByRole("button", { name: "Abrir ordem" }).click();
  await expect(page.getByRole("heading", { name: "Ordem nº 1" })).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/nova$/);
  await page.goBack();
  await expect(page.getByRole("link", { name: /nº 1/ })).toBeVisible();
});
