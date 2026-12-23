// PostgreSQL de verdade, sem Docker. Usado no desenvolvimento e nos testes.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import EmbeddedPostgres from "embedded-postgres";

const require = createRequire(createRequire(import.meta.url).resolve("embedded-postgres"));

function windowsBinaries() {
  return path.join(path.dirname(require.resolve("@embedded-postgres/windows-x64")), "..", "native");
}

/** O PostgreSQL não abre arquivos com caminho de 260 caracteres ou mais no Windows. */
function checkPathLength() {
  if (process.platform !== "win32") return;
  if (path.join(windowsBinaries(), "share/postgresql.conf.sample").length >= 260)
    throw new Error("A pasta do projeto tem um caminho longo demais. Mova-a para algo como C:\\projetos\\bancada.");
}

/**
 * No Windows, a biblioteca mata o PostgreSQL à força, o que deixa processos
 * órfãos e impede o próximo início. Aqui pedimos que ele encerre sozinho.
 */
async function stopServer(server, databaseDir) {
  if (process.platform !== "win32") return server.stop();
  // No Ctrl+C, o PostgreSQL recebe o mesmo sinal e pode já ter encerrado.
  if (!existsSync(path.join(databaseDir, "postmaster.pid"))) return;
  execFileSync(path.join(windowsBinaries(), "bin/pg_ctl.exe"), ["stop", "-D", databaseDir, "-m", "fast", "-w"], {
    stdio: "ignore",
  });
}

/**
 * `disposable`: troca segurança contra queda de energia por velocidade. Só para testes.
 * @param {{ port: number; dir: string; disposable?: boolean }} options
 */
export async function startDb({ port, dir, disposable = false }) {
  checkPathLength();
  const databaseDir = path.resolve(dir);
  const server = new EmbeddedPostgres({
    databaseDir,
    port,
    user: "postgres",
    password: "postgres",
    // Com `false`, apagar a pasta ao parar falha no Windows (EBUSY).
    persistent: true,
    // Sem isto, o Windows cria o banco em WIN1252 e recusa emojis.
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    postgresFlags: disposable
      ? ["-c", "fsync=off", "-c", "synchronous_commit=off", "-c", "full_page_writes=off"]
      : [],
    onLog: () => {},
  });

  if (!existsSync(path.join(databaseDir, "PG_VERSION"))) await server.initialise();
  await server.start();
  // Impede que a biblioteca mate o processo à força quando o Node encerra.
  if (process.platform === "win32") server.process = undefined;

  const client = server.getPgClient();
  await client.connect();
  const found = await client.query("SELECT 1 FROM pg_database WHERE datname = 'bancada'");
  if (found.rowCount === 0) await client.query("CREATE DATABASE bancada");
  await client.end();

  return {
    url: `postgresql://postgres:postgres@127.0.0.1:${port}/bancada`,
    stop: () => stopServer(server, databaseDir),
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const db = await startDb({ port: 55432, dir: ".local-db-55432" });
  console.log(`Banco local pronto em ${db.url}\nCtrl+C para parar.`);
  const stop = async () => {
    await db.stop();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}
