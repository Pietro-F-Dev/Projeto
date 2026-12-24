import { randomInt } from "node:crypto";
import { expect, type Request } from "@playwright/test";
import { addContract, createCompany, invite, newEmail, newPerson, PASSWORD, test } from "./helpers";

const json = { "content-type": "application/json" };

test("cadastro não aceita campos a mais nem corpo gigante", async ({ request, baseURL }) => {
  const headers = { ...json, origin: baseURL! };
  const email = newEmail("intruso");
  const response = await request.post("/api/auth/sign-up/email", {
    headers,
    data: { name: "Intruso", email, password: PASSWORD, id: "escolhido", emailVerified: true, role: "ADMIN" },
  });
  const user = (await response.json()).user;
  expect(user?.id).not.toBe("escolhido");
  expect(user?.emailVerified ?? false).toBe(false);

  const huge = await request.post("/api/auth/sign-up/email", {
    headers,
    data: { name: "Grande", email: newEmail("grande"), password: PASSWORD, extra: "x".repeat(200_000) },
  });
  expect(huge.status()).toBe(413);
});

test("a sexta senha errada em um minuto é barrada", async ({ request, baseURL }) => {
  const attempt = () =>
    request.post("/api/auth/sign-in/email", { headers: { ...json, origin: baseURL! }, data: { email: "x@exemplo.test", password: "errada-12345" } });
  const statuses = [];
  for (let i = 0; i < 6; i++) statuses.push((await attempt()).status());
  expect(statuses).toEqual([401, 401, 401, 401, 401, 429]);
});

test("os endereços internos da biblioteca de login ficam fechados", async ({ request }) => {
  for (const path of ["list-sessions", "update-user", "delete-user", "change-email", "forget-password", "sign-in/email/", "../auth/list-sessions", "ok", "error"])
    expect((await request.get(`/api/auth/${path}`, { maxRedirects: 0 })).status(), path).not.toBe(200);
});

test("outro site não executa ações, não abre a demonstração e não embute as telas", async ({ page, baseURL }) => {
  await createCompany(page);
  await page.goto("/conta");
  let captured: Request | undefined;
  page.on("request", (request) => { if (request.method() === "POST" && request.url().endsWith("/conta")) captured = request; });
  await page.getByLabel("Seu nome").fill("Nome certo");
  await page.getByRole("button", { name: "Salvar nome" }).click();
  await expect(page.getByText("Nome alterado.")).toBeVisible();

  const headers = await captured!.allHeaders();
  const clean = Object.fromEntries(Object.entries(headers).filter(([name]) => !name.startsWith(":") && !["content-length", "cookie"].includes(name)));
  const body = captured!.postDataBuffer()!.toString().replace("Nome certo", "Invadido!!");
  const forged = await page.request.post(baseURL + "/conta", { headers: { ...clean, origin: "https://golpe.test" }, data: body });
  expect(forged.status()).toBeGreaterThanOrEqual(400);
  await page.reload();
  await expect(page.getByLabel("Seu nome")).toHaveValue("Nome certo");

  const demo = await page.request.post("/demonstracao/entrar", { headers: { "sec-fetch-site": "cross-site" }, maxRedirects: 0 });
  expect(demo.headers().location).toBe("/demonstracao");
  expect((await page.request.get("/painel")).headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
});

test("o cookie da sessão é protegido e não aceita adulteração", async ({ page, context }) => {
  await createCompany(page);
  const session = (await context.cookies()).find(({ name }) => name.includes("session_token"))!;
  expect(session).toMatchObject({ httpOnly: true, sameSite: "Lax" });
  await context.addCookies([{ ...session, value: `${session.value.slice(0, 5)}XXXX${session.value.slice(9)}` }]);
  await page.goto("/painel");
  await expect(page).toHaveURL(/\/entrar/);
});

test("código em um texto aparece como texto e nunca roda", async ({ page }) => {
  let ran = false;
  page.on("dialog", (dialog) => { ran = true; void dialog.dismiss(); });
  await createCompany(page, `"><img src=x onerror=alert(1)>`);
  await addContract(page, { title: "<script>alert(2)</script>" });
  for (const path of ["/painel", "/contratos", "/agenda", "/relatorios", "/empresa"]) {
    await page.goto(path);
    await expect(page.locator("main")).toBeVisible();
  }
  expect(ran).toBe(false);
  expect(await page.locator("img[src='x'], main svg[onload]").count()).toBe(0);
});

test("de fora ou de outra empresa, as telas internas não abrem", async ({ page, browser }) => {
  await createCompany(page);
  await addContract(page, { title: "Contrato sigiloso" });
  await page.goto("/contratos");
  const path = (await page.locator('main a[href^="/contratos/"]:not([href*="novo"]):not([href*="importar"])').first().getAttribute("href"))!;
  const stranger = await newPerson(browser, page);
  for (const target of [path, "/painel", "/equipe", "/empresa", "/relatorios/exportar", "/agenda/conectar/baixar"]) {
    await stranger.goto(target).catch(() => {});
    await expect(stranger, target).toHaveURL(/\/entrar/);
  }
  await createCompany(stranger, "Outra");
  // O conteúdo inteiro da resposta, e não só o que aparece na tela.
  for (const target of [path, `${path}/editar`, `${path}/carta`]) {
    const response = await stranger.request.get(target);
    expect(await response.text(), target).not.toMatch(/sigiloso|Padaria Sol|3\.200|320000/);
  }
  await stranger.goto(path);
  await expect(stranger.getByText("Contrato sigiloso")).toHaveCount(0);
  expect((await stranger.request.get(`/agenda/${"a".repeat(43)}`)).status()).toBe(404);
});

test("quem sai da equipe perde o acesso na hora", async ({ page, browser }) => {
  await createCompany(page);
  const reader = await invite(browser, page, "LEITOR", "Bia");
  for (const path of ["/equipe", "/empresa", "/contratos/novo", "/contratos/importar"]) {
    await reader.goto(path);
    await expect(reader.getByRole("button", { name: /Convi|Salvar|Importar|Conferir/ }), path).toHaveCount(0);
  }
  await page.goto("/equipe");
  page.once("dialog", (dialog) => void dialog.accept());
  await page.getByRole("button", { name: "Remover Bia" }).click();
  await expect(page.getByText("Bia")).toHaveCount(0);
  await reader.goto("/painel");
  await expect(reader).toHaveURL(/criar-empresa/);
});

test("uma pessoa só não esgota a demonstração para as outras", async ({ playwright, baseURL }) => {
  const enter = async (ip: string) => {
    const context = await playwright.request.newContext({ baseURL, extraHTTPHeaders: { "x-forwarded-for": ip } });
    const response = await context.post("/demonstracao/entrar", { form: { papel: "LEITOR" }, maxRedirects: 0 });
    await context.dispose();
    return response.headers().location;
  };
  const greedy = `198.51.100.${randomInt(1, 255)}`;
  const results = [];
  for (let i = 0; i < 14; i++) results.push(await enter(greedy));
  expect(results.at(-1)).toContain("aviso=");
  expect(await enter(`192.0.2.${randomInt(1, 255)}`)).toBe("/painel");
});
