import { isDemoUser } from "@vigente/backend/domain/demo";
import { AppError } from "@vigente/backend/domain/errors";
import type { Role } from "@vigente/backend/domain/permissions";
import { auth } from "@vigente/backend/server/auth";
import { enterDemo } from "@vigente/backend/server/demo";
import { visitorIp } from "@/lib/site";

const roles: Role[] = ["ADMIN", "GESTOR", "LEITOR"];

function goTo(path: string, cookies: string[] = []) {
  const headers = new Headers({ location: path, "cache-control": "no-store" });
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(null, { status: 303, headers });
}

export async function POST(request: Request) {
  // Outro site não pode trocar a sessão de quem está visitando.
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return goTo("/demonstracao");

  const session = await auth.api.getSession({ headers: request.headers });
  // Não derruba a sessão de quem já tem conta de verdade.
  if (session && !isDemoUser(session.user.id)) return goTo("/demonstracao?aviso=conta");

  const form = await request.formData().catch(() => new FormData());
  const role = roles.find((option) => option === form.get("papel")) ?? "ADMIN";
  try {
    const cookies = await enterDemo(role, new Date(), visitorIp(request.headers));
    // Ao trocar de papel, a sessão anterior não fica esquecida no banco.
    if (session) await auth.api.signOut({ headers: request.headers }).catch(() => {});
    return goTo("/painel", cookies);
  } catch (error) {
    // A recusa por excesso é esperada: registrá-la deixaria um ataque encher os registros.
    if (!(error instanceof AppError)) console.error("Falha ao abrir a demonstração", error);
    return goTo("/demonstracao?aviso=indisponivel");
  }
}
