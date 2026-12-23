import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./db";

const attempts = { window: 60, max: 5 };

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true, minPasswordLength: 10 },
  rateLimit: {
    enabled: true,
    // Na hospedagem há várias cópias do servidor; a contagem precisa ser comum.
    storage: "database",
    customRules: { "/sign-in/email": attempts, "/sign-up/email": attempts },
  },
});
