import { beforeEach, expect, test } from "vitest";
import { DEMO_COMPANY_ID, demoPeople } from "../../src/domain/demo";
import { situations } from "../../src/domain/contract";
import type { Actor, Role } from "../../src/domain/permissions";
import { auth, handleAuth } from "../../src/server/auth";
import { updateCompany } from "../../src/server/companies";
import { prisma } from "../../src/server/db";
import { enterDemo } from "../../src/server/demo";
import { createInvite } from "../../src/server/invites";
import { listContracts } from "../../src/server/contract-search";
import { listMyReminders } from "../../src/server/reminders";
import { removeMember } from "../../src/server/team";
import { addContract, createCompanyWith, resetDb } from "./helpers";

beforeEach(resetDb);

const actor = (role: Role): Actor => ({ userId: demoPeople[role].id, companyId: DEMO_COMPANY_ID, role });
const DAY = 24 * 60 * 60 * 1000;

async function whoIs(cookies: string[]) {
  const cookie = cookies.map((value) => value.split(";")[0]).join("; ");
  return (await auth.api.getSession({ headers: new Headers({ cookie }) }))?.user.id;
}

test("entra com o papel escolhido", async () => {
  for (const role of ["ADMIN", "GESTOR", "LEITOR"] as const)
    expect(await whoIs(await enterDemo(role))).toBe(demoPeople[role].id);
});

test("mostra 25 contratos em todas as situações, com histórico coerente", async () => {
  const now = new Date();
  await enterDemo("ADMIN", now);
  expect(await prisma.contract.count()).toBe(25);
  for (const situation of situations)
    expect((await listContracts(actor("ADMIN"), { situation }, now)).total, situation).toBeGreaterThan(0);
  const contracts = await prisma.contract.findMany({ include: { events: true, periods: true } });
  for (const contract of contracts) {
    const times = contract.events.map((event) => event.createdAt.getTime());
    expect(Math.max(...times)).toBeLessThanOrEqual(now.getTime());
    const first = contract.events.reduce((a, b) => (a.createdAt < b.createdAt ? a : b));
    expect(first.type, contract.title).toBe("CRIADO");
    for (const period of contract.periods)
      expect(contract.startsOn.getTime() - period.endsOn.getTime()).toBe(DAY);
  }
});

test("cada papel encontra lembretes seus na demonstração", async () => {
  await enterDemo("ADMIN");
  for (const role of ["ADMIN", "GESTOR", "LEITOR"] as const)
    expect((await listMyReminders(actor(role))).total, role).toBeGreaterThan(0);
});

test("entradas simultâneas montam a demonstração uma vez", async () => {
  await Promise.all(Array.from({ length: 4 }, () => enterDemo("ADMIN")));
  expect(await prisma.company.count()).toBe(1);
  expect(await prisma.contract.count()).toBe(25);
});

test("restaura no dia seguinte, sem tocar em empresas reais", async () => {
  const { actor: real } = await createCompanyWith("ADMIN");
  await addContract(real);
  const now = new Date("2027-01-05T15:00:00Z");
  const total = (who: Actor) => prisma.contract.count({ where: { companyId: who.companyId } });
  await enterDemo("ADMIN", now);
  await addContract(actor("ADMIN"));
  await enterDemo("ADMIN", new Date(now.getTime() + 60_000));
  expect(await total(actor("ADMIN"))).toBe(26);
  await enterDemo("ADMIN", new Date(now.getTime() + DAY));
  expect(await total(actor("ADMIN"))).toBe(25);
  expect(await total(real)).toBe(1);
});

test("não deixa convidar, remover pessoas nem mudar a empresa", async () => {
  await enterDemo("ADMIN");
  const owner = actor("ADMIN");
  for (const attempt of [
    () => createInvite(owner, "LEITOR"),
    () => removeMember(owner, demoPeople.LEITOR.id),
    () => updateCompany(owner, { name: "Outra" }),
  ])
    await expect(attempt()).rejects.toMatchObject({ code: "FORBIDDEN", message: /demonstração/ });
});

test("segura uma enxurrada de entradas", async () => {
  await enterDemo("ADMIN");
  await prisma.session.createMany({
    data: Array.from({ length: 300 }, (_, i) => ({
      id: `s${i}`,
      token: `t${i}`,
      userId: demoPeople.ADMIN.id,
      expiresAt: new Date(Date.now() + DAY),
      updatedAt: new Date(),
    })),
  });
  await expect(enterDemo("ADMIN")).rejects.toMatchObject({ code: "INVALID" });
});

test("o e-mail da demonstração não pode ser cadastrado por outra pessoa", async () => {
  await expect(
    auth.api.signUpEmail({
      body: { name: "Intruso", email: demoPeople.ADMIN.email.toUpperCase(), password: "senha-segura-1" },
    }),
  ).rejects.toMatchObject({ statusCode: 400 });
  expect(await whoIs(await enterDemo("ADMIN"))).toBe(demoPeople.ADMIN.id);
});

// Na demonstração, várias pessoas usam a mesma conta. Listar sessões mostraria o IP das outras,
// e encerrar sessões ou mudar o nome atrapalharia todo mundo.
test("o login só oferece os endereços que o site usa", async () => {
  const open = new Set<string>();
  for (const endpoint of Object.values(auth.api) as { path?: string; options?: { method?: string | string[] } }[]) {
    if (!endpoint.path) continue;
    const method = [endpoint.options?.method ?? "GET"].flat()[0];
    const response = await handleAuth(
      new Request(`http://localhost:3000/api/auth${endpoint.path.replace(/:\w+/g, "x")}`, {
        method,
        headers: { origin: "http://localhost:3000", "content-type": "application/json", "x-forwarded-for": "203.0.113.9" },
        body: method === "GET" ? undefined : "{}",
      }),
    );
    if (response.status !== 404) open.add(endpoint.path);
  }
  expect([...open].sort()).toEqual(["/get-session", "/sign-in/email", "/sign-out", "/sign-up/email"]);
});

test("demonstração traz propostas para comparar e regras de reajuste", async () => {
  await enterDemo("ADMIN");
  expect(await prisma.quote.count()).toBe(5);
  expect((await prisma.contract.groupBy({ by: ["adjustBy"] })).map((group) => group.adjustBy)).toEqual(
    expect.arrayContaining(["IPCA", "INPC", "IGPM", "FIXO", null]),
  );
});
