import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Os dois lados usam o mesmo .env, na pasta principal.
if (existsSync("../.env")) process.loadEnvFile("../.env");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Migrações precisam de conexão direta, sem pool.
  datasource: { url: process.env.DIRECT_URL || process.env.DATABASE_URL || "" },
});
