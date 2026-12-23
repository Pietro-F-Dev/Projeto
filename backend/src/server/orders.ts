import "server-only";
import { z } from "zod";
import { AppError } from "../domain/errors";
import type { Actor } from "../domain/permissions";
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

async function findWarranty(tx: Prisma.TransactionClient, actor: Actor, number: number) {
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
