import { defineConfig } from "@playwright/test";

const baseURL = "http://localhost:3100";

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/setup.ts",
  fullyParallel: true,
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  // No GitHub, cada falha aparece explicada na página da verificação.
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    locale: "pt-BR",
    trace: "retain-on-failure",
    // O Edge já vem no Windows e dispensa baixar outro navegador. Abre com perfil limpo.
    channel: process.platform === "win32" ? "msedge" : undefined,
  },
  projects: [
    { name: "computador", use: { viewport: { width: 1280, height: 800 } } },
    { name: "celular", use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
  ],
  webServer: {
    command: "npx next start -p 3100",
    url: baseURL,
    env: {
      DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:55434/bancada",
      BETTER_AUTH_SECRET: "segredo-usado-somente-nos-testes-1234",
      BETTER_AUTH_URL: baseURL,
    },
  },
});
