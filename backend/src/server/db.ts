import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

function createClient() {
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString: process.env.DATABASE_URL,
      // Com o banco lotado, é melhor avisar logo do que deixar a página esperando sem fim.
      connectionTimeoutMillis: 10_000,
    }),
    // Num pico, a transação espera a vez em vez de falhar em 2 segundos.
    transactionOptions: { maxWait: 8_000 },
  });
}

// Em desenvolvimento o Next recarrega os módulos; guardar o cliente evita
// abrir uma conexão nova a cada mudança. Depois de mudar as tabelas a classe é outra,
// e o cliente antigo não conhece as novas: aí ele é refeito.
const globalForPrisma = globalThis as { prisma?: unknown };
const saved = globalForPrisma.prisma;

export const prisma = saved instanceof PrismaClient ? saved : createClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
