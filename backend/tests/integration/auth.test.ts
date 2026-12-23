import { beforeEach, expect, test } from "vitest";
import { auth } from "../../src/server/auth";
import { prisma } from "../../src/server/db";
import { resetDb } from "./helpers";

beforeEach(resetDb);

function post(path: string, body: object, ip = "203.0.113.1") {
  return auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
        "x-forwarded-for": ip,
      },
      body: JSON.stringify(body),
    }),
  );
}

const signUp = (email: string, password: string) =>
  post("/sign-up/email", { name: "Pessoa", email, password });
const signIn = (email: string, password: string, ip?: string) =>
  post("/sign-in/email", { email, password }, ip);

test("cadastra e entra com e-mail e senha", async () => {
  expect((await signUp("ana@exemplo.test", "senha-segura-1")).status).toBe(200);
  const res = await signIn("ANA@exemplo.test", "senha-segura-1");
  expect(res.status).toBe(200);
  expect(res.headers.get("set-cookie")).toContain("HttpOnly");
});

test("recusa senha com menos de 10 caracteres", async () => {
  expect((await signUp("bia@exemplo.test", "123456789")).status).toBe(400);
});

test("bloqueia a sexta tentativa em um minuto", async () => {
  const results = [];
  for (let i = 0; i < 6; i++) results.push((await signIn("x@exemplo.test", "errada-1234")).status);
  expect(results).toEqual([401, 401, 401, 401, 401, 429]);
});

test("o bloqueio de uma pessoa não atinge outra conexão", async () => {
  for (let i = 0; i < 6; i++) await signIn("x@exemplo.test", "errada-1234");
  expect((await signIn("x@exemplo.test", "errada-1234", "198.51.100.7")).status).toBe(401);
});

test("recusa nome vazio ou longo demais, mesmo sem passar pela tela", async () => {
  const send = (name: string, email: string) =>
    post("/sign-up/email", { name, email, password: "senha-segura-1" });
  expect((await send("   ", "vazio@exemplo.test")).status).toBe(400);
  expect((await send("a".repeat(81), "longo@exemplo.test")).status).toBe(400);
  expect((await send("  Ana  ", "ana@exemplo.test")).status).toBe(200);
  expect((await prisma.user.findMany()).map((user) => user.name)).toEqual(["Ana"]);
});
