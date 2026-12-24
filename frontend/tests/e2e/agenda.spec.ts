import { formatPlainDate } from "@vigente/backend/domain/dates";
import { expect } from "@playwright/test";
import { addContract, createCompany, daysFromNow, invite, sideScroll, test } from "./helpers";

test("agenda mostra as datas do mês, o dia escolhido e troca de mês", async ({ page }) => {
  await createCompany(page);
  await page.getByRole("link", { name: "Agenda", exact: true }).click();
  await expect(page.getByText("Nenhum contrato tem data marcada daqui para a frente.")).toBeVisible();
  await addContract(page); // decidir em 10 dias, fim em 40
  const limit = daysFromNow(10);
  await page.goto(`/agenda?mes=${limit.slice(0, 7)}`);
  const list = page.getByRole("list", { name: "Datas" });
  await expect(list).toContainText("Aluguel da loja");
  expect(await sideScroll(page)).toBe(0);

  const day = Number(limit.slice(8));
  await page.getByRole("link", { name: new RegExp(`^${day} de .*, 1 data$`) }).click();
  await expect(page).toHaveURL(new RegExp(`dia=${limit}`));
  await expect(list.getByRole("listitem")).toHaveCount(1);
  await list.getByRole("link", { name: /Aluguel da loja/ }).click();
  await expect(page.getByText(`Decida até ${formatPlainDate(limit)}, em 10 dias`)).toBeVisible();

  await page.goto("/agenda?mes=2027-13&dia=nada");
  const title = page.getByRole("heading", { level: 2 }).first();
  const current = await title.textContent();
  await page.getByRole("link", { name: "Próximo mês" }).click();
  await expect(title).not.toHaveText(current!);
  await page.getByRole("link", { name: "Hoje" }).click();
  await expect(title).toHaveText(current!);
});

test("leitor vê a agenda sem valores", async ({ page, browser }) => {
  await createCompany(page);
  await addContract(page);
  const reader = await invite(browser, page, "LEITOR", "Bia");
  const limit = daysFromNow(10);
  await reader.goto(`/agenda?mes=${limit.slice(0, 7)}`);
  await expect(reader.getByRole("list", { name: "Datas" })).toContainText("Aluguel da loja");
  expect(await reader.content()).not.toMatch(/R\$|3\.200|320000/);
});
