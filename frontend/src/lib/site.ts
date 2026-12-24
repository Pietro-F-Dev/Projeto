import "server-only";

/** Endereço público do site, sem barra no fim. */
export const siteUrl = (request: Request) =>
  (process.env.BETTER_AUTH_URL || new URL(request.url).origin).replace(/\/+$/, "");
