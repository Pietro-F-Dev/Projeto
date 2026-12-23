import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Fora do Next, este pacote só impediria os testes de rodar.
const alias = {
  "server-only": fileURLToPath(new URL("./tests/server-only.ts", import.meta.url)),
};

export default defineConfig({
  test: {
    projects: [
      { resolve: { alias }, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      {
        resolve: { alias },
        test: {
          name: "integration",
          include: ["tests/integration/**/*.test.ts"],
          globalSetup: ["tests/integration/setup.ts"],
          // Todos os arquivos dividem o mesmo banco.
          fileParallelism: false,
          env: {
            DATABASE_URL: "postgresql://postgres:postgres@127.0.0.1:55433/bancada",
            BETTER_AUTH_SECRET: "segredo-usado-somente-nos-testes-1234",
            BETTER_AUTH_URL: "http://localhost:3000",
          },
          testTimeout: 15_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
