import axe from "axe-core";
import { expect, type Page } from "@playwright/test";
import { test } from "./helpers";

async function problems(page: Page) {
  // Leva as entradas animadas ao fim: no meio do caminho, o contraste é outro.
  await page.evaluate(() => {
    for (const animation of document.getAnimations()) if (animation.effect?.getTiming().iterations !== Infinity) animation.finish();
  });
  await page.evaluate(axe.source);
  return page.evaluate(async () => {
    const { violations } = await (window as unknown as { axe: typeof axe }).axe.run(document, {
      runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
    });
    return violations.flatMap(({ id, nodes }) =>
      nodes.map((node) => `${id}: ${node.target.join(" ")} ${node.failureSummary?.split("\n").slice(1, 2).join("").trim()}`),
    );
  });
}

async function check(page: Page, path: string) {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(path);
  for (const theme of ["claro", "escuro"]) {
    await page.evaluate((value) => localStorage.setItem("tema", value), theme);
    await page.reload();
    expect.soft(await problems(page), `${path} no tema ${theme}`).toEqual([]);
  }
}

for (const path of ["/", "/entrar", "/cadastrar", "/privacidade"])
  test(`${path} sem falhas de acessibilidade`, ({ page }) => check(page, path));

const inside = ["/painel", "/contratos", "/contratos/novo", "/contratos/importar", "/agenda", "/agenda/conectar", "/relatorios", "/equipe", "/empresa", "/conta"];

for (const path of [...inside, "um contrato"])
  test(`${path} sem falhas de acessibilidade`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Entrar com a conta demo" }).first().click();
    await expect(page.getByText(/Seu papel/)).toBeVisible();
    if (path !== "um contrato") return check(page, path);
    await page.getByRole("link", { name: /Aluguel da loja Centro/ }).first().click();
    await page.waitForURL(/\/contratos\/.+/);
    await check(page, new URL(page.url()).pathname);
  });

test("as respostas levam os cabeçalhos de segurança", async ({ request }) => {
  const headers = (await request.get("/")).headers();
  expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(headers["referrer-policy"]).toBe("same-origin");
  expect(headers["x-powered-by"]).toBeUndefined();
});
