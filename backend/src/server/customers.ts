import "server-only";
import type { Actor } from "../domain/permissions";
import { normalizePhone } from "../domain/phone";
import { searchable } from "../domain/text";
import { assertCan } from "./actor";
import { prisma } from "./db";
import { escapeLike } from "./validation";

/** Busca por trecho do telefone ou do nome. Menos de 3 caracteres não busca nada. */
export async function findCustomers(actor: Actor, query: string) {
  assertCan(actor, "customer.viewContact");
  const text = searchable(query);
  const digits = query.replace(/\D/g, "");
  const byPhone = !/\p{L}/u.test(text);
  if ((byPhone ? digits : text).length < 3) return [];
  return prisma.customer.findMany({
    where: {
      companyId: actor.companyId,
      ...(byPhone ? { phone: { contains: normalizePhone(digits) ?? digits } } : { search: { contains: escapeLike(text) } }),
    },
    select: { id: true, name: true, phone: true },
    orderBy: { name: "asc" },
    take: 8,
  });
}
