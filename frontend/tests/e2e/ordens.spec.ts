import { expect } from "@playwright/test";
import { createCompany, fillDevice, inviteTech, openOrder, sideScroll, test } from "./helpers";

test("atendimento abre a ordem e o técnico cuida dela", async ({ page, browser }) => {
  test.slow();
  await createCompany(page);
  await page.getByRole("link", { name: "Nova ordem" }).click();
  await expect(page.getByText("Não anote a senha do aparelho.")).toBeVisible();
  expect(await sideScroll(page)).toBe(0);
  await openOrder(page);
  await expect(page.getByTestId("status")).toHaveText("Recebido");
  await expect(page.getByRole("link", { name: "(11) 98765-4321" })).toBeVisible();
  expect(await sideScroll(page)).toBe(0);

  const tech = await inviteTech(browser, page);
  await tech.goto("/ordens/1");
  await expect(tech.getByText("João Conceição")).toBeVisible();
  await expect(tech.getByText("98765-4321")).toHaveCount(0);
  await tech.getByRole("button", { name: "Iniciar análise" }).click();
  await expect(tech.getByTestId("status")).toHaveText("Em análise");
  await tech.getByLabel("Responsável").selectOption({ label: "Beto Técnico" });
  await tech.getByRole("button", { name: "Salvar responsável" }).click();
  const history = tech.getByRole("list", { name: "Histórico" });
  await expect(history.getByText("Responsável: Beto Técnico")).toBeVisible();
  await tech.getByLabel("Diagnóstico").fill("Trocar a tela");
  await tech.getByRole("button", { name: "Salvar diagnóstico" }).click();
  await expect(history.getByText("Trocar a tela")).toBeVisible();
  await tech.getByLabel("Nova nota").fill("Peça pedida");
  await tech.getByRole("button", { name: "Adicionar nota" }).click();
  await expect(history.getByText("Peça pedida")).toBeVisible();
  await expect(tech.getByLabel("Nova nota")).toHaveValue("");

  // A dona ainda está com a versão antiga na tela.
  await page.goto("/ordens/1");
  await tech.getByLabel("Diagnóstico").fill("Trocar tela e bateria");
  await tech.getByRole("button", { name: "Salvar diagnóstico" }).click();
  await expect(history.getByText("Trocar tela e bateria")).toBeVisible();
  await page.getByLabel("Diagnóstico").fill("Só limpeza");
  await page.getByRole("button", { name: "Salvar diagnóstico" }).click();
  await expect(page.getByText("Outra pessoa alterou esta ordem.")).toBeVisible();
  await expect(page.getByLabel("Diagnóstico")).toHaveValue("Só limpeza");

  await tech.goto("/ordens/nova");
  await expect(tech.getByText("Você não tem acesso a esta página.")).toBeVisible();
});

test("cliente conhecido é encontrado pelo telefone", async ({ page }) => {
  await createCompany(page);
  await openOrder(page);
  await page.goto("/ordens/nova");
  await page.getByLabel("Telefone").fill("11 98765 4321");
  await page.getByRole("button", { name: "Usar João Conceição" }).click();
  await expect(page.getByLabel("Nome do cliente")).toHaveCount(0);
  await fillDevice(page, "iPhone 13");
  await page.getByRole("button", { name: "Abrir ordem" }).click();
  await expect(page.getByRole("heading", { name: "Ordem nº 2" })).toBeVisible();
  await expect(page.getByText("João Conceição")).toBeVisible();
});

test("erro na entrada mantém o formulário preenchido", async ({ page }) => {
  await createCompany(page);
  await page.goto("/ordens/nova");
  await page.getByLabel("Nome do cliente").fill("Carla");
  await page.getByLabel("Telefone").fill("98765-4321");
  await fillDevice(page);
  await page.getByRole("button", { name: "Abrir ordem" }).click();
  await expect(page.getByText("Informe o telefone do cliente com DDD.")).toBeVisible();
  await expect(page.getByLabel("Modelo")).toHaveValue("iPhone 12");
  await expect(page.getByLabel("Defeito relatado")).toHaveValue("Tela trincada");
  await page.getByLabel("Telefone").fill("11 98765-4321");
  await page.getByRole("button", { name: "Abrir ordem" }).click();
  await expect(page.getByRole("heading", { name: "Ordem nº 1" })).toBeVisible();
});

test("devolução sem conserto pede motivo e encerra a ordem", async ({ page }) => {
  await createCompany(page);
  await openOrder(page);
  await page.getByRole("button", { name: "Devolver sem conserto" }).click();
  await page.getByLabel("Motivo da devolução").fill("Placa sem reparo");
  await page.getByRole("button", { name: "Confirmar", exact: true }).click();
  await expect(page.getByTestId("status")).toHaveText("Devolução pendente");
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Registrar devolução" }).click();
  await expect(page.getByTestId("status")).toHaveText("Devolvido");
  await expect(page.getByText("Placa sem reparo")).toBeVisible();
  await expect(page.getByRole("button", { name: "Salvar diagnóstico" })).toHaveCount(0);
});

test("ordem que não existe mostra página não encontrada", async ({ page }) => {
  await createCompany(page);
  for (const path of ["/ordens/999", "/ordens/abc", "/ordens/99999999999"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: "Página não encontrada" })).toBeVisible();
  }
});

test("painel, lista e busca encontram a ordem", async ({ page }) => {
  await createCompany(page);
  await expect(page.getByText("Nenhuma ordem em andamento.")).toBeVisible();
  await openOrder(page);
  await page.getByRole("link", { name: "Painel" }).click();
  await expect(page.getByRole("heading", { name: "Recebido" })).toBeVisible();
  const card = page.getByRole("link", { name: /nº 1/ });
  await expect(card).toContainText("João Conceição");
  expect(await sideScroll(page)).toBe(0);

  await page.getByRole("link", { name: "Ordens", exact: true }).click();
  await expect(card).toBeVisible();
  expect(await sideScroll(page)).toBe(0);
  await page.getByLabel("Buscar ordem").fill("conceicao");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page.getByText("1 ordem encontrada")).toBeVisible();
  await expect(card).toBeVisible();
  expect(page.url()).not.toContain("conceicao");
  await page.getByLabel("Buscar ordem").fill("notebook");
  await page.getByRole("button", { name: "Buscar", exact: true }).click();
  await expect(page.getByText("Nenhuma ordem encontrada")).toBeVisible();
  await page.getByRole("button", { name: "Limpar busca" }).click();
  await expect(card).toBeVisible();

  await page.getByLabel("Etapa").selectOption({ label: "Entregue" });
  await page.getByRole("button", { name: "Filtrar" }).click();
  await expect(page.getByText("Nenhuma ordem por aqui.")).toBeVisible();
  await expect(page).toHaveURL(/etapa=ENTREGUE/);
  await card.waitFor({ state: "detached" });
});
