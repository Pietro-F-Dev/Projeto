import { expect } from "@playwright/test";
import { addContract, createCompany, daysFromNow, invite, sideScroll, test } from "./helpers";

test("lembrete nasce no contrato, aparece na agenda e é concluído no painel", async ({ page }) => {
  await createCompany(page);
  await addContract(page);
  await page.getByRole("button", { name: "Novo lembrete" }).click();
  await page.getByLabel("O que lembrar").fill("Ligar para a imobiliária");
  const date = daysFromNow(2);
  await page.getByLabel("Dia", { exact: true }).fill(date);
  await page.getByRole("button", { name: "Guardar lembrete" }).click();
  const list = page.getByRole("list", { name: "Lembretes" });
  await expect(list).toContainText("Ligar para a imobiliária");
  await expect(list).toContainText("Em 2 dias");
  expect(await sideScroll(page)).toBe(0);

  await page.goto(`/agenda?dia=${date}`);
  await expect(page.getByRole("list", { name: "Datas" })).toContainText("Ligar para a imobiliária");
  expect(await sideScroll(page)).toBe(0);

  await page.goto("/painel");
  await expect(page.getByRole("heading", { name: "Seus lembretes" })).toBeVisible();
  await page.getByRole("button", { name: "Concluir: Ligar para a imobiliária" }).click();
  await expect(page.getByText("Lembrete concluído.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Seus lembretes" })).toHaveCount(0);

  await page.getByRole("link", { name: /Aluguel da loja/ }).first().click();
  await page.getByRole("button", { name: "Reabrir: Ligar para a imobiliária" }).click();
  await expect(list.getByRole("button", { name: "Concluir: Ligar para a imobiliária" })).toBeVisible();
  await page.getByRole("button", { name: "Excluir: Ligar para a imobiliária" }).click();
  await page.getByRole("button", { name: "Confirmar exclusão" }).click();
  await expect(page.getByText("Nenhum lembrete neste contrato.")).toBeVisible();
});

test("leitor conclui o lembrete que recebeu, mas não cria nem exclui", async ({ page, browser }) => {
  await createCompany(page);
  await addContract(page);
  const contract = page.url();
  const reader = await invite(browser, page, "LEITOR", "Bia");
  await page.goto(contract);
  await page.getByRole("button", { name: "Novo lembrete" }).click();
  await page.getByLabel("O que lembrar").fill("Conferir a chave reserva");
  await page.getByLabel("Dia", { exact: true }).fill(daysFromNow(1));
  await page.getByLabel("Para quem").selectOption("Bia");
  await page.getByRole("button", { name: "Guardar lembrete" }).click();
  await expect(page.getByRole("list", { name: "Lembretes" })).toContainText("Bia");

  await reader.goto(contract);
  await expect(reader.getByRole("list", { name: "Lembretes" })).toContainText("Amanhã");
  await expect(reader.getByRole("button", { name: "Novo lembrete" })).toHaveCount(0);
  await expect(reader.getByRole("button", { name: /^Excluir/ })).toHaveCount(0);
  await reader.getByRole("button", { name: "Concluir: Conferir a chave reserva" }).click();
  await expect(reader.getByRole("button", { name: "Reabrir: Conferir a chave reserva" })).toBeVisible();
});
