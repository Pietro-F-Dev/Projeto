import { expect } from "@playwright/test";
import { PASSWORD, test } from "./helpers";

test("a senha pode ser conferida antes de entrar", async ({ page }) => {
  await page.goto("/entrar");
  const password = page.getByLabel("Senha");
  await password.fill(PASSWORD);
  await expect(password).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Mostrar senha" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue(PASSWORD);
  await page.getByRole("button", { name: "Ocultar senha" }).click();
  await expect(password).toHaveAttribute("type", "password");
});

test("o cadastro fala de empresa, e as telas de acesso cabem na largura", async ({ page }) => {
  for (const path of ["/entrar", "/demonstracao", "/cadastrar"]) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  await expect(page.getByText("Depois você cadastra a empresa e convida a equipe.")).toBeVisible();
});

test("a aba do navegador mostra o ícone da Vigente", async ({ page, request }) => {
  await page.goto("/entrar");
  for (const [selector, type] of [
    ['link[rel="icon"][type="image/svg+xml"]', "image/svg+xml"],
    ['link[rel="apple-touch-icon"]', "image/png"],
  ]) {
    const href = await page.locator(selector).getAttribute("href", { timeout: 5000 });
    const response = await request.get(href!);
    expect(response.ok()).toBe(true);
    expect(response.headers()["content-type"]).toContain(type);
  }
});
