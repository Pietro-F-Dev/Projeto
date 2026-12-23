import { isDemoUser } from "@bancada/backend/domain/demo";
import type { Role } from "@bancada/backend/domain/permissions";
import { auth } from "@bancada/backend/server/auth";
import { enterDemo } from "@bancada/backend/server/demo";

const roles: Role[] = ["DONO", "ATENDENTE", "TECNICO"];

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
  const role = roles.find((option) => option === form.get("papel")) ?? "DONO";
  try {
    const cookies = await enterDemo(role);
    // Ao trocar de papel, a sessão anterior não fica esquecida no banco.
    if (session) await auth.api.signOut({ headers: request.headers }).catch(() => {});
    return goTo("/painel", cookies);
  } catch (error) {
    console.error("Falha ao abrir a demonstração", error);
    return goTo("/demonstracao?aviso=indisponivel");
  }
}
