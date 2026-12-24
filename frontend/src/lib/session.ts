import "server-only";
import { findActor } from "@vigente/backend/server/actor";
import { auth } from "@vigente/backend/server/auth";
import type { Actor } from "@vigente/backend/domain/permissions";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

/** O `cache` evita repetir a consulta na mesma requisição. */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/** Usuário da sessão, ou null. */
export const getSessionUser = async () => (await getSession())?.user ?? null;

export async function requireUser() {
  return (await getSessionUser()) ?? redirect("/entrar");
}

/** Toda página e ação interna começa por aqui: o papel vem do banco a cada requisição. */
export const requireActor = cache(async (): Promise<Actor> => {
  const user = await requireUser();
  return (await findActor(user.id)) ?? redirect("/criar-empresa");
});
