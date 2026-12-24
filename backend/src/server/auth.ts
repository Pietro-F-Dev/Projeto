import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError } from "better-auth/api";
import { DEMO_EMAIL_DOMAIN } from "../domain/demo";
import { AppError } from "../domain/errors";
import { prisma } from "./db";
import { limitPerMinute } from "./rate-limit";
import { hashToken } from "./tokens";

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

const MAX_BODY = 10_000;
const MAX_SIGN_INS = 20;

/** Para de ler assim que passa do limite: o tamanho informado no pedido pode ser falso. */
async function readUpTo(request: Request, max: number): Promise<string | null> {
  if (!request.body) return "";
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.byteLength;
    if (size > max) return null;
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

/**
 * O limite da biblioteca é por endereço de internet. Este é por conta, para quem tenta a mesma
 * de muitos lugares, e recusa antes da conferência da senha, que é cara de propósito.
 */
async function mayTry(body: string): Promise<boolean> {
  let email: unknown;
  try {
    email = JSON.parse(body)?.email;
  } catch {
    return true; // A biblioteca responde ao formato errado.
  }
  try {
    await limitPerMinute(`entrar:${hashToken(String(email).trim().toLowerCase())}`, MAX_SIGN_INS);
    return true;
  } catch (error) {
    if (error instanceof AppError) return false;
    throw error;
  }
}

const publicPaths = ["/get-session", "/sign-in/email", "/sign-up/email", "/sign-out"];

/**
 * Só o que o site usa. A biblioteca traz outros endereços, como o que lista as sessões da
 * conta com o IP de cada uma: na demonstração, isso mostraria dados de outros visitantes.
 */
export async function handleAuth(request: Request): Promise<Response> {
  const path = new URL(request.url).pathname.replace(/^\/api\/auth/, "");
  if (!publicPaths.includes(path)) return new Response("Not Found", { status: 404 });
  // Nome, e-mail e senha cabem de sobra. Um corpo enorme só serviria para ocupar o servidor.
  if (request.method === "POST") {
    const body = await readUpTo(request, MAX_BODY);
    if (body === null) return new Response("Content Too Large", { status: 413 });
    if (path === "/sign-in/email" && !(await mayTry(body))) return new Response("Too Many Requests", { status: 429 });
    return auth.handler(new Request(request.url, { method: "POST", headers: request.headers, body }));
  }
  return auth.handler(request);
}
