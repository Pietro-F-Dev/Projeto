import { expect } from "@playwright/test";
import { addContract, createCompany, sideScroll, test } from "./helpers";

test("a faixa do contrato muda com a situação e as datas não se atropelam", async ({ page }) => {
  await createCompany(page);
  // Aviso curto: a data limite fica quase em cima do fim.
  await addContract(page, { endsIn: 200, notice: 3 });
  const band = () => page.locator("main .full-bleed").evaluate((node) => getComputedStyle(node).backgroundColor);
  const green = await band();
  const boxes = await page.locator("[data-line-date]").evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect()).map(({ left, right, top }) => ({ left, right, top })));
  expect(boxes).toHaveLength(3);
  for (const [i, box] of boxes.entries()) if (i > 0) expect(box.left).toBeGreaterThanOrEqual(boxes[i - 1].right);
  expect(await sideScroll(page)).toBe(0);

  await addContract(page, { title: "Internet", endsIn: 10, notice: 30 });
  await expect.poll(band).not.toBe(green);
  await page.goto("/contratos");
  await expect.poll(band).toBe(green);
});

test("apontar uma situação destaca a fatia e troca o número do anel", async ({ page, isMobile }) => {
  test.skip(isMobile, "no toque, o link abre a lista");
  await createCompany(page);
  await addContract(page);
  await addContract(page, { title: "Internet", endsIn: 200 });
  await page.goto("/painel");
  const center = page.getByTestId("centro-do-anel");
  await expect(center).toHaveText(/^2\s*contratos$/);
  await page.getByRole("list", { name: "Contratos por situação" }).getByRole("link", { name: /Em dia/ }).hover();
  await expect(center).toHaveText(/^1\s*Em dia$/);
  await page.getByRole("heading", { name: "Situação dos contratos" }).hover();
  await expect(center).toHaveText(/^2\s*contratos$/);
});

test("conta nova é levada ao primeiro contrato", async ({ page }) => {
  await createCompany(page);
  await expect(page.getByText("Nenhum contrato cadastrado.")).toBeVisible();
  await page.locator("main").getByRole("link", { name: "Cadastrar o primeiro" }).click();
  await expect(page.getByRole("heading", { name: "Novo contrato" })).toBeVisible();
});
