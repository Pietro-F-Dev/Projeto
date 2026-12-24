import "server-only";

/** Endereço público do site, sem barra no fim. */
export const siteUrl = (request: Request) =>
  (process.env.BETTER_AUTH_URL || new URL(request.url).origin).replace(/\/+$/, "");

/** A hospedagem preenche este cabeçalho e descarta o que o visitante tentar inventar. */
export const visitorIp = (headers: Headers) => headers.get("x-forwarded-for")?.split(",")[0].trim().slice(0, 64) || "desconhecido";
