import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { DEMO_EMAIL_DOMAIN } from "../domain/demo";
import { prisma } from "./db";

export const MIN_PASSWORD = 10;

const attempts = { window: 60, max: 5 };

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  emailAndPassword: { enabled: true, minPasswordLength: MIN_PASSWORD },
  databaseHooks: {
    user: {
      create: {
        // A tela já confere, mas o endereço do cadastro pode ser chamado direto.
        before: async (user) => {
          const name = user.name.trim();
          if (!name || name.length > 80)
            throw new APIError("BAD_REQUEST", { message: "Informe um nome com até 80 caracteres." });
          if (user.email.toLowerCase().endsWith(`@${DEMO_EMAIL_DOMAIN}`))
            throw new APIError("BAD_REQUEST", { message: "Use outro e-mail." });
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

const publicPaths = ["/get-session", "/sign-in/email", "/sign-up/email", "/sign-out"];

/**
 * Só o que o site usa. A biblioteca traz outros endereços, como o que lista as sessões da
 * conta com o IP de cada uma: na demonstração, isso mostraria dados de outros visitantes.
 */
export async function handleAuth(request: Request): Promise<Response> {
  const path = new URL(request.url).pathname.replace(/^\/api\/auth/, "");
  if (!publicPaths.includes(path)) return new Response("Not Found", { status: 404 });
  return auth.handler(request);
}
