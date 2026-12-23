import { beforeEach, expect, test } from "vitest";
import { DEMO_COMPANY_ID, demoPeople } from "../../src/domain/demo";
import { orderStatuses } from "../../src/domain/order-status";
import type { Actor, Role } from "../../src/domain/permissions";
import { auth, handleAuth } from "../../src/server/auth";
import { updateCompany } from "../../src/server/companies";
import { prisma } from "../../src/server/db";
import { enterDemo } from "../../src/server/demo";
import { createInvite } from "../../src/server/invites";
import { getBoard, searchOrders } from "../../src/server/order-search";
import { changeStatus, getOrder } from "../../src/server/orders";
import { removeMember } from "../../src/server/team";
import { createCompanyWith, openOrder, resetDb } from "./helpers";

beforeEach(resetDb);

const actor = (role: Role): Actor => ({ userId: demoPeople[role].id, companyId: DEMO_COMPANY_ID, role });
const DAY = 24 * 60 * 60 * 1000;

async function whoIs(cookies: string[]) {
  const cookie = cookies.map((value) => value.split(";")[0]).join("; ");
  return (await auth.api.getSession({ headers: new Headers({ cookie }) }))?.user.id;
}

test("entra com o papel escolhido", async () => {
  for (const role of ["DONO", "ATENDENTE", "TECNICO"] as const)
    expect(await whoIs(await enterDemo(role))).toBe(demoPeople[role].id);
});

test("mostra 25 ordens em todas as etapas, com histórico coerente", async () => {
  const now = new Date();
  await enterDemo("DONO", now);
  const { total } = await searchOrders(actor("DONO"), {});
  expect(total).toBe(25);
  for (const status of orderStatuses)
    expect((await searchOrders(actor("DONO"), { status })).total, status).toBeGreaterThan(0);
  const board = await getBoard(actor("DONO"), now);
  expect(board.flatMap((column) => column.orders).some((order) => order.stale)).toBe(true);
  const orders = await prisma.order.findMany({ include: { events: { orderBy: { createdAt: "asc" } } } });
  for (const order of orders) {
    const stages = order.events.filter((event) => event.to);
    expect(stages[0].type).toBe("ABERTA");
    expect(stages.at(-1)?.to).toBe(order.status);
    for (let i = 1; i < stages.length; i++) expect(stages[i].from).toBe(stages[i - 1].to);
    for (const event of order.events) expect(event.createdAt.getTime()).toBeLessThanOrEqual(now.getTime());
    expect(order.statusSince).toEqual(stages.at(-1)?.createdAt);
  }
  // A próxima ordem continua a numeração.
  const last = Math.max(...orders.map((order) => order.number));
  expect(await openOrder(actor("ATENDENTE"))).toEqual({ number: last + 1 });
});

test("entradas simultâneas montam a demonstração uma vez", async () => {
  await Promise.all(Array.from({ length: 4 }, () => enterDemo("DONO")));
  expect(await prisma.company.count()).toBe(1);
  expect(await prisma.order.count()).toBe(25);
});

test("restaura no dia seguinte, sem tocar em empresas reais", async () => {
  const { actor: real } = await createCompanyWith("DONO");
  await openOrder(real);
  const now = new Date("2027-01-05T15:00:00Z");
  await enterDemo("DONO", now);
  const [first] = (await searchOrders(actor("DONO"), { status: "RECEBIDO" })).orders;
  await changeStatus(actor("DONO"), first.number, { to: "EM_ANALISE", version: 1 });
  await openOrder(actor("DONO"));

  await enterDemo("DONO", new Date(now.getTime() + 60_000));
  expect((await searchOrders(actor("DONO"), {})).total).toBe(26);

  await enterDemo("DONO", new Date(now.getTime() + DAY));
  expect((await searchOrders(actor("DONO"), {})).total).toBe(25);
  expect((await getOrder(actor("DONO"), first.number)).status).toBe("RECEBIDO");
  expect((await searchOrders(real, {})).total).toBe(1);
});

test("não deixa convidar, remover pessoas nem mudar a empresa", async () => {
  await enterDemo("DONO");
  const owner = actor("DONO");
  for (const attempt of [
    () => createInvite(owner, "TECNICO"),
    () => removeMember(owner, demoPeople.TECNICO.id),
    () => updateCompany(owner, { name: "Outra" }),
  ])
    await expect(attempt()).rejects.toMatchObject({ code: "FORBIDDEN", message: /demonstração/ });
});

test("segura uma enxurrada de entradas", async () => {
  await enterDemo("DONO");
  await prisma.session.createMany({
    data: Array.from({ length: 60 }, (_, i) => ({
      id: `s${i}`,
      token: `t${i}`,
      userId: demoPeople.DONO.id,
      expiresAt: new Date(Date.now() + DAY),
      updatedAt: new Date(),
    })),
  });
  await expect(enterDemo("DONO")).rejects.toMatchObject({ code: "INVALID" });
});

test("o e-mail da demonstração não pode ser cadastrado por outra pessoa", async () => {
  await expect(
    auth.api.signUpEmail({
      body: { name: "Intruso", email: demoPeople.DONO.email.toUpperCase(), password: "senha-segura-1" },
    }),
  ).rejects.toMatchObject({ statusCode: 400 });
  expect(await whoIs(await enterDemo("DONO"))).toBe(demoPeople.DONO.id);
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
