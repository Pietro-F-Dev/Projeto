import type { Role } from "./permissions";

/** Empresa fictícia, igual para todos os visitantes. */
export const DEMO_COMPANY_ID = "demo";

/** Domínio reservado: ninguém consegue se cadastrar com ele. */
export const DEMO_EMAIL_DOMAIN = "demo.invalid";

export const demoPeople: Record<Role, { id: string; name: string; email: string }> = {
  ADMIN: { id: "demo-admin", name: "Helena Prado", email: `admin@${DEMO_EMAIL_DOMAIN}` },
  GESTOR: { id: "demo-gestor", name: "Caio Nunes", email: `gestor@${DEMO_EMAIL_DOMAIN}` },
  LEITOR: { id: "demo-leitor", name: "Bia Rocha", email: `leitor@${DEMO_EMAIL_DOMAIN}` },
};

export const isDemoUser = (userId: string) =>
  Object.values(demoPeople).some((person) => person.id === userId);
