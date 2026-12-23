import "server-only";
import { createHmac, randomUUID } from "node:crypto";
import { calendarDaysBetween } from "../domain/dates";
import { DEMO_COMPANY_ID, demoPeople } from "../domain/demo";
import { AppError } from "../domain/errors";
import type { Role } from "../domain/permissions";
import { searchable } from "../domain/text";
import type { Prisma } from "../generated/prisma/client";
import { auth } from "./auth";
import { prisma } from "./db";
import { demoCustomers, demoOrders, demoPath } from "./demo-data";

const FIRST_NUMBER = 1001;
const MAX_ENTRIES_PER_MINUTE = 60;
const DAY_MS = 24 * 60 * 60 * 1000;
const demoUserIds = Object.values(demoPeople).map((person) => person.id);

/** Ninguém digita esta senha: ela sai do segredo do servidor e só existe para abrir a sessão. */
async function demoPassword() {
  const { secret } = await auth.$context;
  return createHmac("sha256", secret).update("conta de demonstração").digest("hex");
}

function buildOrders(now: Date) {
  const customers = demoCustomers.map((name, index) => ({
    id: randomUUID(),
    companyId: DEMO_COMPANY_ID,
    name,
    phone: `1190000${String(index + 1).padStart(4, "0")}`,
    search: searchable(name),
  }));
  const devices: Prisma.DeviceCreateManyInput[] = [];
  const orders: Prisma.OrderCreateManyInput[] = [];
  const events: Prisma.OrderEventCreateManyInput[] = [];

  demoOrders.forEach((row, index) => {
    const { type, brand, model, status } = row;
    const orderId = randomUUID();
    const deviceId = randomUUID();
    const customerId = customers[row.customer].id;
    const path = demoPath[status];
    // Nada no futuro: a entrada fica algumas horas antes do momento atual.
    const createdAt = new Date(now.getTime() - row.opened * DAY_MS - 3 * 60 * 60 * 1000);
    const statusSince = path.length === 1 ? createdAt : new Date(now.getTime() - row.since * DAY_MS - 60 * 60 * 1000);
    const at = (step: number) =>
      new Date(
        createdAt.getTime() +
          ((statusSince.getTime() - createdAt.getTime()) * step) / Math.max(1, path.length - 1),
      );
    const event = { companyId: DEMO_COMPANY_ID, orderId };

    devices.push({
      id: deviceId,
      companyId: DEMO_COMPANY_ID,
      customerId,
      type,
      brand,
      model,
      search: searchable(`${type} ${brand} ${model}`),
    });
    orders.push({
      id: orderId,
      companyId: DEMO_COMPANY_ID,
      number: FIRST_NUMBER + index,
      requestId: orderId,
      customerId,
      deviceId,
      issue: row.issue,
      accessories: row.accessories,
      diagnosis: row.diagnosis,
      status,
      statusSince,
      assigneeId: row.assigned ? demoPeople.TECNICO.id : null,
      createdById: demoPeople.ATENDENTE.id,
      createdAt,
    });
    path.forEach((to, step) => {
      const byDesk = ["RECEBIDO", "AGUARDANDO_APROVACAO", "EM_CONSERTO", "ENTREGUE", "DEVOLVIDO"].includes(to);
      events.push({
        ...event,
        type: step === 0 ? "ABERTA" : "ETAPA",
        from: step === 0 ? null : path[step - 1],
        to,
        text: to === "DEVOLUCAO_PENDENTE" ? row.reason : null,
        authorId: byDesk ? demoPeople.ATENDENTE.id : demoPeople.TECNICO.id,
        createdAt: at(step),
      });
    });
    const during = path.length > 1 ? new Date((at(1).getTime() + at(Math.min(2, path.length - 1)).getTime()) / 2) : createdAt;
    if (row.assigned)
      events.push({
        ...event,
        type: "RESPONSAVEL",
        text: demoPeople.TECNICO.name,
        authorId: demoPeople.TECNICO.id,
        createdAt: new Date(at(1).getTime() + 1),
      });
    if (row.diagnosis)
      events.push({ ...event, type: "DIAGNOSTICO", text: row.diagnosis, authorId: demoPeople.TECNICO.id, createdAt: during });
    if (row.note)
      events.push({ ...event, type: "NOTA", text: row.note, authorId: demoPeople.ATENDENTE.id, createdAt: during });
  });
  return { customers, devices, orders, events };
}

const needsRestore = (company: { createdAt: Date } | null, now: Date) =>
  !company || calendarDaysBetween(company.createdAt, now) > 0;

/** Monta a demonstração na primeira entrada de cada dia. A data da empresa diz quando foi a última vez. */
async function restoreIfNeeded(now: Date) {
  const where = { id: DEMO_COMPANY_ID };
  if (!needsRestore(await prisma.company.findUnique({ where }), now)) return;

  const { password } = await auth.$context;
  const hash = await password.hash(await demoPassword());
  await prisma.$transaction(
    async (tx) => {
      // Só uma entrada restaura. As outras esperam aqui e encontram tudo pronto.
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(7310)`;
      if (!needsRestore(await tx.company.findUnique({ where }), now)) return;

      await tx.company.deleteMany({ where });
      await tx.session.deleteMany({
        where: { userId: { in: demoUserIds }, createdAt: { lt: new Date(now.getTime() - DAY_MS) } },
      });
      for (const { id, name, email } of Object.values(demoPeople)) {
        await tx.user.upsert({
          where: { id },
          create: { id, name, email, emailVerified: true, updatedAt: now },
          update: { name, email },
        });
        await tx.account.upsert({
          where: { id },
          create: { id, accountId: id, providerId: "credential", userId: id, password: hash, updatedAt: now },
          update: { password: hash },
        });
      }
      const { customers, devices, orders, events } = buildOrders(now);
      await tx.company.create({
        data: {
          id: DEMO_COMPANY_ID,
          name: "Oficina Demonstração",
          phone: "(11) 90000-0000",
          createdAt: now,
          nextOrderNumber: FIRST_NUMBER + orders.length,
          members: {
            create: (Object.keys(demoPeople) as Role[]).map((role) => ({ role, userId: demoPeople[role].id })),
          },
        },
      });
      await tx.customer.createMany({ data: customers });
      await tx.device.createMany({ data: devices });
      await tx.order.createMany({ data: orders });
      await tx.orderEvent.createMany({ data: events });
    },
    { maxWait: 10_000, timeout: 20_000 },
  );
}

/** Abre uma sessão na demonstração. Devolve os cookies para a resposta. */
export async function enterDemo(role: Role, now = new Date()): Promise<string[]> {
  // A entrada não passa pelo limite de tentativas do login, então tem o seu.
  const recent = await prisma.session.count({
    where: { userId: { in: demoUserIds }, createdAt: { gt: new Date(Date.now() - 60_000) } },
  });
  if (recent >= MAX_ENTRIES_PER_MINUTE)
    throw new AppError("INVALID", "Muita gente entrou agora. Tente de novo em um minuto.");
  await restoreIfNeeded(now);
  const response = await auth.api.signInEmail({
    body: { email: demoPeople[role].email, password: await demoPassword() },
    asResponse: true,
  });
  if (!response.ok) throw new Error(`A demonstração não abriu a sessão (${response.status}).`);
  return response.headers.getSetCookie();
}
