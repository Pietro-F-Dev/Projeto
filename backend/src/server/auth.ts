import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { prisma } from "./db";

const attempts = { window: 60, max: 5 };

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true, minPasswordLength: 10 },
  databaseHooks: {
    user: {
      create: {
        // A tela já confere, mas o endereço do cadastro pode ser chamado direto.
        before: async (user) => {
          const name = user.name.trim();
          if (!name || name.length > 80)
            throw new APIError("BAD_REQUEST", { message: "Informe um nome com até 80 caracteres." });
          return { data: { ...user, name } };
        },
      },
    },
  },
  rateLimit: {
    enabled: true,
    // Na hospedagem há várias cópias do servidor; a contagem precisa ser comum.
    storage: "database",
    customRules: { "/sign-in/email": attempts, "/sign-up/email": attempts },
  },
});
