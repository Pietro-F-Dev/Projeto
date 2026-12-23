import "server-only";
import { calendarDaysBetween } from "../domain/dates";
import { isFinal, isStale, orderStatuses, type OrderStatus } from "../domain/order-status";
import { can, type Actor } from "../domain/permissions";
import { normalizePhone } from "../domain/phone";
import { searchable } from "../domain/text";
import type { Prisma } from "../generated/prisma/client";
import { prisma } from "./db";
import { isOrderNumber } from "./orders";
import { escapeLike } from "./validation";

const BOARD_LIMIT = 50;
const PAGE_SIZE = 30;

const cardFields = {
  number: true,
  status: true,
  statusSince: true,
  createdAt: true,
  device: { select: { brand: true, model: true } },
  customer: { select: { name: true } },
  assignee: { select: { name: true } },
} satisfies Prisma.OrderSelect;

function toCard(order: Prisma.OrderGetPayload<{ select: typeof cardFields }>, now: Date) {
  return {
    number: order.number,
    status: order.status,
    deviceName: `${order.device.brand} ${order.device.model}`,
    customerName: order.customer.name,
    assigneeName: order.assignee?.name ?? null,
    ageDays: calendarDaysBetween(order.createdAt, now),
    stale: isStale(order.status, order.statusSince, now),
  };
}

export type OrderCard = ReturnType<typeof toCard>;

/** Ordens em andamento, por etapa, das mais antigas para as mais novas. */
export async function getBoard(actor: Actor, now = new Date()) {
  const { companyId } = actor;
  return Promise.all(
    orderStatuses
      .filter((status) => !isFinal(status))
      .map(async (status) => {
        const where = { companyId, status };
        const [total, orders] = await Promise.all([
          prisma.order.count({ where }),
          prisma.order.findMany({
            where,
            select: cardFields,
            orderBy: { number: "asc" },
            take: BOARD_LIMIT,
          }),
        ]);
        return { status, total, orders: orders.map((order) => toCard(order, now)) };
      }),
  );
}

function matching(actor: Actor, query: string): Prisma.OrderWhereInput {
  const text = searchable(query.slice(0, 100));
  if (!text) return {};
  const digits = text.replace(/\D/g, "");
  const onlyNumber = /^#?\d+$/.test(text) && isOrderNumber(Number(digits)) ? Number(digits) : null;
  if (text.startsWith("#")) return { number: onlyNumber ?? 0 };

  const contains = escapeLike(text);
  const options: Prisma.OrderWhereInput[] = [{ device: { search: { contains } } }];
  if (onlyNumber) options.push({ number: onlyNumber });
  // O técnico não tem acesso ao contato, então a busca não pode revelar por outro caminho.
  if (can(actor.role, "customer.viewContact")) {
    options.push({ customer: { search: { contains } } });
    if (digits.length >= 3 && !/\p{L}/u.test(text))
      options.push({ customer: { phone: { contains: normalizePhone(digits) ?? digits } } });
  }
  return { OR: options };
}

/** Todas as ordens, inclusive as encerradas, das mais novas para as mais antigas. */
export async function searchOrders(
  actor: Actor,
  input: { query?: string; status?: OrderStatus; mine?: boolean; page?: number },
  now = new Date(),
) {
  const where: Prisma.OrderWhereInput = {
    ...matching(actor, input.query ?? ""),
    companyId: actor.companyId,
    status: input.status,
    assigneeId: input.mine ? actor.userId : undefined,
  };
  const total = await prisma.order.count({ where });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const wanted = input.page ?? 1;
  const page = Number.isInteger(wanted) && wanted >= 1 ? Math.min(wanted, pages) : 1;
  const orders = await prisma.order.findMany({
    where,
    select: cardFields,
    orderBy: { number: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });
  return { orders: orders.map((order) => toCard(order, now)), page, pages, total };
}
