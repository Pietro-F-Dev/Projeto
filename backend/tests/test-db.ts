import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startDb } from "../scripts/local-db.mjs";

const backend = fileURLToPath(new URL("..", import.meta.url));
const prismaCli = path.join(
  path.dirname(createRequire(import.meta.url).resolve("prisma/package.json")),
  "build/index.js",
);

/** Abre um banco só de testes já com as migrações. Devolve a função que o fecha. */
export async function openTestDb(port: number) {
  const db = await startDb({ port, dir: path.join(backend, `.local-db-${port}`), disposable: true });
  try {
    execFileSync(process.execPath, [prismaCli, "migrate", "deploy"], {
      cwd: backend,
      env: { ...process.env, DATABASE_URL: db.url, DIRECT_URL: db.url },
      stdio: "pipe",
    });
  } catch (error) {
    await db.stop();
    throw error;
  }
  return () => db.stop();
}
