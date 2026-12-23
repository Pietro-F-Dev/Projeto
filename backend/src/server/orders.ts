import "server-only";
import { z } from "zod";
import { AppError } from "../domain/errors";
import { findTransition, isFinal, orderStatuses, teamActions, type OrderStatus } from "../domain/order-status";
import { can, type Actor } from "../domain/permissions";
import { normalizePhone } from "../domain/phone";
import { searchable } from "../domain/text";
import type { Prisma } from "../generated/prisma/client";
import { assertCan } from "./actor";
import { isUniqueViolation } from "./companies";
import { prisma } from "./db";
import { optionalText, requiredText } from "./validation";

type NewCustomer = { name: string; phone: string; email?: string };

export type CreateOrderInput = {
  /** Gerado ao abrir o formulário. Repetir o envio não cria outra ordem. */
  requestId: string;
  customer: { id: string } | NewCustomer;
  device: { type: string; brand: string; model: string; serial?: string };
  issue: string;
  accessories?: string;
  warrantyOfNumber?: number;
};

function parseCustomer(input: NewCustomer) {
  const name = requiredText(input.name, 80, "Informe o nome do cliente, com até 80 caracteres.");
  const phone = normalizePhone(input.phone);
  if (!phone) throw new AppError("INVALID", "Informe o telefone do cliente com DDD.");
  const email = optionalText(input.email, 200, "Informe um e-mail mais curto.");
  if (email && !z.email().safeParse(email).success)
    throw new AppError("INVALID", "Confira o e-mail do cliente.");
  return { name, phone, email, search: searchable(name) };
}

function parseDevice(input: CreateOrderInput["device"]) {
  const device = {
    type: requiredText(input.type, 60, "Informe o tipo do aparelho, com até 60 caracteres."),
    brand: requiredText(input.brand, 60, "Informe a marca, com até 60 caracteres."),
    model: requiredText(input.model, 60, "Informe o modelo, com até 60 caracteres."),
    serial: optionalText(input.serial, 60, "O número de série pode ter até 60 caracteres."),
  };
  return { ...device, search: searchable(Object.values(device).filter(Boolean).join(" ")) };
}

/** Cabe na coluna do banco. Fora disso, a ordem não existe. */
export function isOrderNumber(number: number): boolean {
  return Number.isInteger(number) && number >= 1 && number <= 2_147_483_647;
}

const orderNotFound = () => new AppError("NOT_FOUND", "Esta ordem não foi encontrada.");

async function findWarranty(tx: Prisma.TransactionClient, actor: Actor, number: number) {
  if (!isOrderNumber(number)) throw new AppError("NOT_FOUND", "A ordem original não foi encontrada.");
  const order = await tx.order.findUnique({
    where: { companyId_number: { companyId: actor.companyId, number } },
    select: { id: true, status: true },
  });
  if (!order) throw new AppError("NOT_FOUND", "A ordem original não foi encontrada.");
  if (order.status !== "ENTREGUE")
    throw new AppError("INVALID", "A garantia só vale para uma ordem já entregue.");
  return order.id;
}

export async function createOrder(actor: Actor, input: CreateOrderInput): Promise<{ number: number }> {
  assertCan(actor, "order.create");
  const requestId = requiredText(input.requestId, 100, "Recarregue a página e tente de novo.");
  const newCustomer = "id" in input.customer ? null : parseCustomer(input.customer);
  const device = parseDevice(input.device);
  const issue = requiredText(input.issue, 2000, "Descreva o defeito, com até 2000 caracteres.");
  const accessories = optionalText(input.accessories, 500, "Resuma os acessórios em até 500 caracteres.");
  const { companyId, userId } = actor;

  try {
    return await prisma.$transaction(async (tx) => {
      // Trava a linha da empresa: quem chega ao mesmo tempo espera e recebe o número seguinte.
      const { nextOrderNumber } = await tx.company.update({
        where: { id: companyId },
        data: { nextOrderNumber: { increment: 1 } },
        select: { nextOrderNumber: true },
      });
      const warrantyOfId =
        input.warrantyOfNumber === undefined ? null : await findWarranty(tx, actor, input.warrantyOfNumber);
      const customer = newCustomer
        ? await tx.customer.create({ data: { ...newCustomer, companyId } })
        : await tx.customer.findFirst({
            where: { id: (input.customer as { id: string }).id, companyId },
          });
      if (!customer) throw new AppError("NOT_FOUND", "Este cliente não foi encontrado.");
      const { id: deviceId } = await tx.device.create({
        data: { ...device, companyId, customerId: customer.id },
      });
      const order = await tx.order.create({
        data: {
          companyId,
          number: nextOrderNumber - 1,
          requestId,
          customerId: customer.id,
          deviceId,
          issue,
          accessories,
          warrantyOfId,
          createdById: userId,
          events: { create: { companyId, type: "ABERTA", to: "RECEBIDO", authorId: userId } },
        },
      });
      return { number: order.number };
    });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    // O mesmo envio chegou duas vezes: devolve a ordem que já foi criada.
    return prisma.order.findUniqueOrThrow({
      where: { companyId_requestId: { companyId, requestId } },
      select: { number: true },
    });
  }
}

export async function getOrder(actor: Actor, number: number) {
  if (!isOrderNumber(number)) throw orderNotFound();
  const seesContact = can(actor.role, "customer.viewContact");
  const order = await prisma.order.findUnique({
    where: { companyId_number: { companyId: actor.companyId, number } },
    select: {
      number: true,
      status: true,
      statusSince: true,
      version: true,
      issue: true,
      accessories: true,
      diagnosis: true,
      createdAt: true,
      device: { select: { type: true, brand: true, model: true, serial: true } },
      // Para o técnico, o contato nem sai do banco.
      customer: { select: { id: true, name: true, phone: seesContact, email: seesContact } },
      assignee: { select: { id: true, name: true } },
      warrantyOf: { select: { number: true } },
      events: {
        orderBy: [{ createdAt: "desc" }],
        select: {
          id: true,
          type: true,
          from: true,
          to: true,
          text: true,
          createdAt: true,
          author: { select: { name: true } },
        },
      },
    },
  });
  if (!order) throw orderNotFound();
  const { customer, warrantyOf, events, ...rest } = order;
  return {
    ...rest,
    customer: {
      name: customer.name,
      ...(seesContact
        ? { id: customer.id, contact: { phone: customer.phone, email: customer.email } }
        : {}),
    },
    warrantyOfNumber: warrantyOf?.number ?? null,
    events: events.map(({ author, ...event }) => ({ ...event, authorName: author.name })),
    actions: teamActions(order.status, actor.role),
  };
}

export type OrderDetail = Awaited<ReturnType<typeof getOrder>>;

type Change = {
  data: Prisma.OrderUncheckedUpdateManyInput;
  event: Pick<Prisma.OrderEventUncheckedCreateInput, "type" | "from" | "to" | "text">;
};

/**
 * Toda alteração passa por aqui: confere a versão que a pessoa estava vendo,
 * grava a mudança e o histórico juntos.
 */
async function updateOrder(
  actor: Actor,
  number: number,
  version: number,
  decide: (status: OrderStatus, tx: Prisma.TransactionClient) => Change | Promise<Change>,
): Promise<void> {
  if (!isOrderNumber(number)) throw orderNotFound();
  const { companyId, userId } = actor;
  const conflict = () =>
    new AppError(
      "CONFLICT",
      "Outra pessoa alterou esta ordem. A página já mostra a versão atual: confira e tente de novo.",
    );
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({
      where: { companyId_number: { companyId, number } },
      select: { id: true, status: true, version: true },
    });
    if (!order) throw orderNotFound();
    if (order.version !== version) throw conflict();
    const { data, event } = await decide(order.status, tx);
    // A versão no filtro resolve a disputa: só a primeira gravação encontra a linha.
    const { count } = await tx.order.updateMany({
      where: { id: order.id, companyId, version },
      data: { ...data, version: { increment: 1 } },
    });
    if (count !== 1) throw conflict();
    await tx.orderEvent.create({ data: { ...event, companyId, orderId: order.id, authorId: userId } });
  });
}

function assertOpen(status: OrderStatus) {
  if (isFinal(status)) throw new AppError("INVALID", "Esta ordem já foi encerrada.");
}

export async function changeStatus(
  actor: Actor,
  number: number,
  input: { to: OrderStatus; version: number; reason?: string },
): Promise<void> {
  const { to, version } = input;
  await updateOrder(actor, number, version, (from) => {
    const transition = orderStatuses.includes(to) ? findTransition(from, to) : null;
    if (!transition || transition.trigger !== "TEAM")
      throw new AppError("INVALID", "Esta mudança de etapa não é permitida.");
    assertCan(actor, transition.permission);
    const text =
      to === "DEVOLUCAO_PENDENTE"
        ? requiredText(input.reason, 500, "Explique o motivo da devolução, com até 500 caracteres.")
        : null;
    return {
      data: { status: to, statusSince: new Date() },
      event: { type: "ETAPA", from, to, text },
    };
  });
}

export async function assignOrder(
  actor: Actor,
  number: number,
  input: { userId: string | null; version: number },
): Promise<void> {
  assertCan(actor, "order.work");
  await updateOrder(actor, number, input.version, async (status, tx) => {
    assertOpen(status);
    if (!input.userId) return { data: { assigneeId: null }, event: { type: "RESPONSAVEL", text: null } };
    // FOR SHARE segura a remoção desta pessoa até a atribuição terminar, e vice-versa.
    const [member] = await tx.$queryRaw<{ name: string }[]>`
      SELECT u."name" FROM "membership" m JOIN "user" u ON u."id" = m."userId"
      WHERE m."userId" = ${input.userId} AND m."companyId" = ${actor.companyId}
      FOR SHARE OF m`;
    if (!member) throw new AppError("INVALID", "Escolha alguém da equipe.");
    return {
      data: { assigneeId: input.userId },
      event: { type: "RESPONSAVEL", text: member.name },
    };
  });
}

export async function saveDiagnosis(
  actor: Actor,
  number: number,
  input: { text: string; version: number },
): Promise<void> {
  assertCan(actor, "order.diagnose");
  const text = requiredText(input.text, 2000, "Escreva o diagnóstico, com até 2000 caracteres.");
  await updateOrder(actor, number, input.version, (status) => {
    assertOpen(status);
    return { data: { diagnosis: text }, event: { type: "DIAGNOSTICO", text } };
  });
}

/** Notas não alteram a ordem, então não disputam versão e valem até depois da entrega. */
export async function addNote(actor: Actor, number: number, note: string): Promise<void> {
  assertCan(actor, "order.diagnose");
  const text = requiredText(note, 2000, "Escreva a nota, com até 2000 caracteres.");
  if (!isOrderNumber(number)) throw orderNotFound();
  const { companyId, userId } = actor;
  const order = await prisma.order.findUnique({
    where: { companyId_number: { companyId, number } },
    select: { id: true },
  });
  if (!order) throw orderNotFound();
  await prisma.orderEvent.create({
    data: { companyId, orderId: order.id, type: "NOTA", text, authorId: userId },
  });
}

/** Só nomes: qualquer pessoa da equipe pode ver, ao contrário da página Equipe. */
export async function listAssignees(actor: Actor) {
  const members = await prisma.membership.findMany({
    where: { companyId: actor.companyId },
    select: { user: { select: { id: true, name: true } } },
    orderBy: { user: { name: "asc" } },
  });
  return members.map((member) => member.user);
}
