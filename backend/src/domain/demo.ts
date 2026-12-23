import type { Role } from "./permissions";

/** Empresa fictícia, igual para todos os visitantes. */
export const DEMO_COMPANY_ID = "demo";

/** Domínio reservado: ninguém consegue se cadastrar com ele. */
export const DEMO_EMAIL_DOMAIN = "demo.invalid";

export const demoPeople: Record<Role, { id: string; name: string; email: string }> = {
  DONO: { id: "demo-dono", name: "Helena Prado", email: `dono@${DEMO_EMAIL_DOMAIN}` },
  ATENDENTE: { id: "demo-atendente", name: "Caio Nunes", email: `atendente@${DEMO_EMAIL_DOMAIN}` },
  TECNICO: { id: "demo-tecnico", name: "Bia Rocha", email: `tecnico@${DEMO_EMAIL_DOMAIN}` },
};

export const isDemoUser = (userId: string) =>
  Object.values(demoPeople).some((person) => person.id === userId);
