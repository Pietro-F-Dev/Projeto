import "server-only";
import { z } from "zod";
import { AppError } from "../domain/errors";
import type { Actor } from "../domain/permissions";
import { Prisma } from "../generated/prisma/client";
import { assertCan, assertNotDemo } from "./actor";
import { prisma } from "./db";

const nameSchema = z.string().trim().min(1).max(80);
const phoneSchema = z.string().trim().max(30).optional();

export function parseName(name: string): string {
  const result = nameSchema.safeParse(name);
  if (!result.success) throw new AppError("INVALID", "Informe um nome com até 80 caracteres.");
  return result.data;
}

export function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export async function createCompany(userId: string, name: string) {
  const validName = parseName(name);
  try {
    // Uma única operação: se o vínculo falhar, a empresa também não é criada.
    return await prisma.company.create({
      data: { name: validName, members: { create: { userId, role: "ADMIN" } } },
    });
  } catch (error) {
    if (isUniqueViolation(error))
      throw new AppError("ALREADY_MEMBER", "Sua conta já faz parte de uma empresa.");
    throw error;
  }
}

export function getCompany(actor: Actor) {
  return prisma.company.findUniqueOrThrow({ where: { id: actor.companyId } });
}

export async function updateCompany(actor: Actor, input: { name: string; phone?: string }) {
  assertCan(actor, "company.manage");
  assertNotDemo(actor);
  const name = parseName(input.name);
  const phone = phoneSchema.safeParse(input.phone);
  if (!phone.success) throw new AppError("INVALID", "Informe um telefone com até 30 caracteres.");
  return prisma.company.update({
    where: { id: actor.companyId },
    data: { name, phone: phone.data || null },
  });
}
