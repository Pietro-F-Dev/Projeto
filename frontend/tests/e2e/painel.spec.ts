import { expect } from "@playwright/test";
import { addContract, createCompany, sideScroll, test } from "./helpers";

test("painel resume as situações e leva à lista filtrada", async ({ page }) => {
  await createCompany(page);
  await addContract(page);
  await page.goto("/painel");
  await expect(page.getByText("1 vigente hoje")).toBeVisible();
  expect(await sideScroll(page)).toBe(0);
  await page.getByRole("list", { name: "Contratos por situação" }).getByRole("link", { name: /Decidir em breve/ }).click();
  await expect(page).toHaveURL(/situacao=DECIDIR/);
  await expect(page.getByRole("link", { name: /Aluguel da loja/ })).toBeVisible();
});

test("no celular o menu fica embaixo e não cobre o fim da página", async ({ page, isMobile }) => {
  test.skip(!isMobile, "só no celular");
  await createCompany(page);
  await addContract(page);
  await page.goto("/painel");
  const nav = page.getByRole("navigation", { name: "Principal" });
  const gap = async () => page.evaluate(() => {
    window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" });
    const menu = document.querySelector('nav[aria-label="Principal"]')!.getBoundingClientRect();
    const last = document.querySelector("main > :last-child")!.getBoundingClientRect();
    return { below: window.innerHeight - menu.bottom, space: menu.top - last.bottom };
  });
  const { below, space } = await gap();
  expect(Math.abs(below)).toBeLessThan(1);
  expect(space).toBeGreaterThanOrEqual(0);
  await nav.getByRole("link", { name: "Relatórios" }).click();
  await expect(page).toHaveURL(/\/relatorios$/);
  await expect(nav.getByRole("link", { name: "Relatórios" })).toHaveAttribute("aria-current", "page");
});
